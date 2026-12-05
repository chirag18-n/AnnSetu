import { PickupTask } from '../models/PickupTask.js';
import { Donation } from '../models/Donation.js';
import { User } from '../models/User.js';
import { CommunityArea } from '../models/CommunityArea.js';

function populateTaskQuery(query) {
  return query
    .populate({
      path: 'donation',
      select:
        'foodName description category quantity unit mealPackets eventType preparationTime expiryTime pickupInstructions allergens foodImage status routeType pickupCity',
      populate: {
        path: 'donor',
        select: 'name organizationName phone address donorType',
      },
    })
    .populate('destinationNgo', 'organizationName phone address city')
    .populate(
      'destinationCommunityArea',
      'name address landmark city localPointOfContact estimatedBeneficiaries'
    )
    .populate('assignedVolunteer', 'name phone city verificationStatus');
}

export async function listAvailableTasks(req, res, next) {
  try {
    const { city, routeType } = req.query;
    const filter = { status: 'open' };
    if (city) filter.pickupCity = new RegExp(city.trim(), 'i');
    if (routeType) filter.routeType = routeType;

    const tasks = await populateTaskQuery(PickupTask.find(filter).sort({ createdAt: -1 }));
    const now = new Date();
    const nonExpiredTasks = tasks.filter(
      (t) => t.donation && (!t.donation.expiryTime || new Date(t.donation.expiryTime) > now)
    );

    return res.json({ tasks: nonExpiredTasks });
  } catch (err) {
    return next(err);
  }
}

export async function listMyTasks(req, res, next) {
  try {
    const filter =
      req.user.role === 'coordinator' ? {} : { assignedVolunteer: req.user._id };

    const tasks = await populateTaskQuery(PickupTask.find(filter).sort({ updatedAt: -1 }));
    return res.json({ tasks });
  } catch (err) {
    return next(err);
  }
}

export async function acceptTask(req, res, next) {
  try {
    const existingTask = await PickupTask.findById(req.params.id).populate('donation');
    if (!existingTask) {
      return res.status(404).json({ message: 'Pickup task not found.' });
    }
    if (
      existingTask.donation?.expiryTime &&
      new Date(existingTask.donation.expiryTime) <= new Date()
    ) {
      return res.status(400).json({
        message: 'Cannot accept pickup for an expired food donation.',
      });
    }

    // Atomic update prevents two volunteers from accepting the same open task
    const task = await PickupTask.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'open',
        assignedVolunteer: null,
      },
      {
        $set: {
          status: 'accepted',
          assignedVolunteer: req.user._id,
          acceptedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!task) {
      return res.status(409).json({
        message: 'This pickup task has already been claimed by another volunteer.',
      });
    }

    const donation = await Donation.findById(task.donation);
    if (donation) {
      donation.status = 'pickup_assigned';
      donation.statusHistory.push({
        status: 'pickup_assigned',
        actor: req.user._id,
        actorRole: req.user.role,
        note: `Volunteer ${req.user.name} accepted pickup task`,
      });
      await donation.save();
    }

    const populated = await populateTaskQuery(PickupTask.findById(task._id));
    return res.json({ task: populated });
  } catch (err) {
    return next(err);
  }
}

export async function updateTaskStatus(req, res, next) {
  try {
    const { status, deliveryNotes, packetsDelivered } = req.body;
    const task = await PickupTask.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Pickup task not found.' });
    }

    const isOwner =
      task.assignedVolunteer && task.assignedVolunteer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'coordinator') {
      return res.status(403).json({
        message: 'Only the assigned volunteer or coordinator can update this pickup task.',
      });
    }

    const validTransitions = {
      accepted: ['collected'],
      collected: ['delivered'],
    };

    if (!validTransitions[task.status]?.includes(status)) {
      return res.status(400).json({
        message: `Invalid status transition from ${task.status} to ${status}.`,
      });
    }

    const donation = await Donation.findById(task.donation);

    if (status === 'collected') {
      if (donation?.expiryTime && new Date(donation.expiryTime) <= new Date()) {
        return res.status(400).json({
          message: 'Food has passed its expiry time and cannot be collected for distribution.',
        });
      }

      task.status = 'collected';
      task.collectedAt = new Date();
      if (donation) {
        donation.status = 'collected';
        donation.statusHistory.push({
          status: 'collected',
          actor: req.user._id,
          actorRole: req.user.role,
          note: `Food collected from donor by ${req.user.name}`,
        });
        await donation.save();
      }
    } else if (status === 'delivered') {
      task.status = 'delivered';
      task.deliveredAt = new Date();
      task.deliveryNotes = (deliveryNotes || '').trim();
      const deliveredMeals = Number(packetsDelivered) || donation?.mealPackets || 0;
      task.packetsDelivered = deliveredMeals;

      if (donation) {
        donation.status = 'delivered';
        donation.statusHistory.push({
          status: 'delivered',
          actor: req.user._id,
          actorRole: req.user.role,
          note:
            task.deliveryNotes ||
            `Delivered ${deliveredMeals} meal packets via ${
              task.routeType === 'community_route' ? 'Community Route' : 'NGO Route'
            }`,
        });
        await donation.save();

        await User.findByIdAndUpdate(donation.donor, {
          $inc: { 'stats.mealsRescued': deliveredMeals },
        });
      }

      if (task.assignedVolunteer) {
        await User.findByIdAndUpdate(task.assignedVolunteer, {
          $inc: {
            'stats.deliveriesCompleted': 1,
            'stats.mealsRescued': deliveredMeals,
          },
        });
      }

      if (task.destinationNgo) {
        await User.findByIdAndUpdate(task.destinationNgo, {
          $inc: {
            'stats.deliveriesCompleted': 1,
            'stats.mealsRescued': deliveredMeals,
          },
        });
      }

      if (task.destinationCommunityArea) {
        await CommunityArea.findByIdAndUpdate(task.destinationCommunityArea, {
          $inc: { totalMealsReceived: deliveredMeals },
        });
      }
    }

    await task.save();

    const populated = await populateTaskQuery(PickupTask.findById(task._id));
    return res.json({ task: populated });
  } catch (err) {
    return next(err);
  }
}

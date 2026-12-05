import { PickupTask } from '../models/PickupTask.js';
import { Donation } from '../models/Donation.js';
import { User } from '../models/User.js';
import { CommunityArea } from '../models/CommunityArea.js';

export async function listTasks(req, res, next) {
  try {
    const { scope = 'open', city, routeType } = req.query;
    const filter = {};

    if (city) {
      filter.pickupCity = new RegExp(city.trim(), 'i');
    }
    if (routeType) {
      filter.routeType = routeType;
    }

    if (scope === 'open') {
      filter.status = 'open';
    } else if (scope === 'mine') {
      filter.assignedVolunteer = req.user._id;
    } else if (scope === 'active') {
      filter.status = { $in: ['open', 'accepted', 'collected'] };
    }

    const tasks = await PickupTask.find(filter)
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
      .populate('destinationCommunityArea', 'name address landmark city localPointOfContact estimatedBeneficiaries')
      .populate('assignedVolunteer', 'name phone city verificationStatus')
      .sort({ createdAt: -1 });

    return res.json({ tasks });
  } catch (err) {
    return next(err);
  }
}

export async function acceptTask(req, res, next) {
  try {
    const task = await PickupTask.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Pickup task not found.' });
    }

    if (task.status !== 'open' || task.assignedVolunteer) {
      return res.status(400).json({ message: 'This pickup task has already been claimed.' });
    }

    task.status = 'accepted';
    task.assignedVolunteer = req.user._id;
    task.acceptedAt = new Date();
    await task.save();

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

    const populated = await PickupTask.findById(task._id)
      .populate('donation')
      .populate('destinationNgo', 'organizationName phone address')
      .populate('destinationCommunityArea', 'name address landmark localPointOfContact')
      .populate('assignedVolunteer', 'name phone');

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

    const populated = await PickupTask.findById(task._id)
      .populate('donation')
      .populate('destinationNgo', 'organizationName phone address')
      .populate('destinationCommunityArea', 'name address landmark localPointOfContact')
      .populate('assignedVolunteer', 'name phone');

    return res.json({ task: populated });
  } catch (err) {
    return next(err);
  }
}

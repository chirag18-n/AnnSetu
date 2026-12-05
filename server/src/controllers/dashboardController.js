import { User } from '../models/User.js';
import { Donation } from '../models/Donation.js';
import { PickupTask } from '../models/PickupTask.js';
import { CommunityArea } from '../models/CommunityArea.js';

export async function getDashboardOverview(req, res, next) {
  try {
    const [
      totalDonations,
      activeDonations,
      deliveredDonations,
      ngoDeclinedCount,
      communityRoutedCount,
      totalVolunteers,
      totalNgos,
      totalCommunityAreas,
      mapDonations,
      mapNgos,
      mapCommunityAreas,
      recentTasks,
    ] = await Promise.all([
      Donation.countDocuments(),
      Donation.countDocuments({
        status: {
          $in: ['available', 'claimed_by_ngo', 'ngo_declined', 'community_approved', 'pickup_assigned', 'collected'],
        },
      }),
      Donation.find({ status: 'delivered' }).select('mealPackets routeType'),
      Donation.countDocuments({ status: 'ngo_declined' }),
      Donation.countDocuments({ routeType: 'community_route' }),
      User.countDocuments({ role: 'volunteer' }),
      User.countDocuments({ role: 'ngo' }),
      CommunityArea.countDocuments({ isActive: true }),
      Donation.find({
        status: { $nin: ['expired', 'cancelled'] },
      })
        .populate('donor', 'name organizationName donorType city')
        .populate('claimedByNgo', 'organizationName city')
        .populate('approvedCommunityArea', 'name city address')
        .sort({ createdAt: -1 })
        .limit(50),
      User.find({ role: 'ngo' })
        .select('organizationName name address city coordinates verificationStatus stats')
        .limit(30),
      CommunityArea.find({ isActive: true }).limit(30),
      PickupTask.find()
        .populate('donation', 'foodName mealPackets pickupCity status')
        .populate('assignedVolunteer', 'name')
        .sort({ updatedAt: -1 })
        .limit(8),
    ]);

    const totalMealsRescued = deliveredDonations.reduce(
      (sum, item) => sum + (item.mealPackets || 0),
      0
    );

    const pendingMealsPipeline = await Donation.aggregate([
      {
        $match: {
          status: {
            $in: ['available', 'claimed_by_ngo', 'ngo_declined', 'community_approved', 'pickup_assigned', 'collected'],
          },
        },
      },
      { $group: { _id: null, total: { $sum: '$mealPackets' } } },
    ]);

    const activeMealPackets = pendingMealsPipeline[0]?.total || 0;

    return res.json({
      stats: {
        totalDonations,
        activeDonations,
        deliveredCount: deliveredDonations.length,
        totalMealsRescued,
        activeMealPackets,
        ngoDeclinedCount,
        communityRoutedCount,
        totalVolunteers,
        totalNgos,
        totalCommunityAreas,
      },
      mapData: {
        donations: mapDonations,
        ngos: mapNgos,
        communityAreas: mapCommunityAreas,
      },
      recentTasks,
    });
  } catch (err) {
    return next(err);
  }
}

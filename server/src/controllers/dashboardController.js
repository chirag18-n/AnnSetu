import { User } from '../models/User.js';
import { Donation } from '../models/Donation.js';
import { PickupTask } from '../models/PickupTask.js';
import { CommunityArea } from '../models/CommunityArea.js';

export async function getDashboardStats(req, res, next) {
  try {
    const now = new Date();
    const [
      totalDonations,
      activeDonations,
      deliveredDonations,
      ngoDeclinedCount,
      communityRoutedCount,
      totalVolunteers,
      totalNgos,
      totalDonors,
      totalCommunityAreas,
      recentDeliveries,
    ] = await Promise.all([
      Donation.countDocuments(),
      Donation.countDocuments({
        status: {
          $in: [
            'available',
            'claimed_by_ngo',
            'ngo_declined',
            'community_approved',
            'pickup_assigned',
            'collected',
          ],
        },
        expiryTime: { $gt: now },
      }),
      Donation.find({ status: 'delivered' }).select('mealPackets routeType'),
      Donation.countDocuments({ status: 'ngo_declined' }),
      Donation.countDocuments({ routeType: 'community_route' }),
      User.countDocuments({ role: 'volunteer' }),
      User.countDocuments({ role: 'ngo' }),
      User.countDocuments({ role: 'donor' }),
      CommunityArea.countDocuments({ isActive: true }),
      PickupTask.find({ status: 'delivered' })
        .select('routeType pickupCity packetsDelivered deliveredAt')
        .populate('donation', 'foodName mealPackets pickupCity routeType')
        .sort({ deliveredAt: -1 })
        .limit(5),
    ]);

    const totalMealsRescued = deliveredDonations.reduce(
      (sum, item) => sum + (item.mealPackets || 0),
      0
    );

    const activeMealsAgg = await Donation.aggregate([
      {
        $match: {
          status: {
            $in: [
              'available',
              'claimed_by_ngo',
              'ngo_declined',
              'community_approved',
              'pickup_assigned',
              'collected',
            ],
          },
          expiryTime: { $gt: now },
        },
      },
      { $group: { _id: null, total: { $sum: '$mealPackets' } } },
    ]);

    return res.json({
      stats: {
        totalDonations,
        activeDonations,
        deliveredCount: deliveredDonations.length,
        totalMealsRescued,
        activeMealPackets: activeMealsAgg[0]?.total || 0,
        ngoDeclinedCount,
        communityRoutedCount,
        totalVolunteers,
        totalNgos,
        totalDonors,
        totalCommunityAreas,
      },
      recentDeliveries,
      dataSource: 'mongodb',
    });
  } catch (err) {
    return next(err);
  }
}

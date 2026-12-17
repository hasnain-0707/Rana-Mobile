import Brand from '../models/Brand.js';
import Mobile from '../models/Mobile.js';
import Inquiry from '../models/Inquiry.js';

/* Public shop stats — safe counts only, no private data */
export async function publicStats(_req, res) {
  const [brands, mobiles, inStock, categories] = await Promise.all([
    Brand.countDocuments(),
    Mobile.countDocuments({ category: 'mobile' }),
    Mobile.countDocuments({ stock: true }),
    Mobile.distinct('category'),
  ]);
  res.json({ brands, mobiles, inStock, categories: categories.length });
}

/* Admin dashboard summary */
export async function adminDashboard(_req, res) {
  const [
    brands, products, mobiles, outOfStock, featured, newInquiries, recentInquiries, popular,
  ] = await Promise.all([
    Brand.countDocuments(),
    Mobile.countDocuments(),
    Mobile.countDocuments({ category: 'mobile' }),
    Mobile.countDocuments({ stock: false }),
    Mobile.countDocuments({ featured: true }),
    Inquiry.countDocuments({ status: 'new' }),
    Inquiry.find().sort({ createdAt: -1 }).limit(5),
    Mobile.find().sort({ views: -1 }).limit(5).select('name price views stock category'),
  ]);
  const valueAgg = await Mobile.aggregate([
    { $match: { stock: true } },
    { $group: { _id: null, total: { $sum: '$price' } } },
  ]);
  const byCategory = await Mobile.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  res.json({
    brands,
    products,
    mobiles,
    parts: products - mobiles,
    outOfStock,
    featured,
    newInquiries,
    inventoryValue: valueAgg[0]?.total || 0,
    byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
    recentInquiries,
    popular,
  });
}

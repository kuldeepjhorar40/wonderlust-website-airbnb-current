const Listing = require('../models/Listing');

// @GET /api/listings
const getListings = async (req, res) => {
  try {
    const { search, city, country, minPrice, maxPrice, propertyType, guests, page = 1, limit = 12 } = req.query;

    const query = { isAvailable: true };

    if (search) {
      query.$text = { $search: search };
    }

    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (country) query['location.country'] = { $regex: country, $options: 'i' };
    if (propertyType) query.propertyType = propertyType;
    if (guests) query.guests = { $gte: parseInt(guests) };

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Listing.countDocuments(query);

    const listings = await Listing.find(query)
      .populate('host', 'name avatar email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: listings.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      listings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @GET /api/listings/:id
const getListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate('host', 'name avatar email bio createdAt');
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }
    res.json({ success: true, listing });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @POST /api/listings
const createListing = async (req, res) => {
  try {
    const { title, description, price, location, amenities, propertyType, guests, bedrooms, bathrooms } = req.body;

    const images = req.files
      ? req.files.map((file) => ({ url: `/uploads/${file.filename}`, caption: '' }))
      : JSON.parse(req.body.images || '[]');

    const listing = await Listing.create({
      title,
      description,
      price: parseFloat(price),
      location: typeof location === 'string' ? JSON.parse(location) : location,
      amenities: typeof amenities === 'string' ? JSON.parse(amenities) : amenities || [],
      propertyType,
      guests: parseInt(guests),
      bedrooms: parseInt(bedrooms),
      bathrooms: parseInt(bathrooms),
      images,
      host: req.user._id,
    });

    await listing.populate('host', 'name avatar email');
    res.status(201).json({ success: true, listing });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @PUT /api/listings/:id
const updateListing = async (req, res) => {
  try {
    let listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found.' });

    if (listing.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this listing.' });
    }

    const updates = { ...req.body };
    if (typeof updates.location === 'string') updates.location = JSON.parse(updates.location);
    if (typeof updates.amenities === 'string') updates.amenities = JSON.parse(updates.amenities);

    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file) => ({ url: `/uploads/${file.filename}`, caption: '' }));
      updates.images = [...(listing.images || []), ...newImages];
    }

    listing = await Listing.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('host', 'name avatar email');

    res.json({ success: true, listing });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @DELETE /api/listings/:id
const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found.' });

    if (listing.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this listing.' });
    }

    await listing.deleteOne();
    res.json({ success: true, message: 'Listing deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @GET /api/listings/host/my-listings
const getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({ host: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, listings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getListings, getListing, createListing, updateListing, deleteListing, getMyListings };
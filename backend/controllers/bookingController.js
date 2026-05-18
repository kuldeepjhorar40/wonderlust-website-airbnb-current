const Booking = require('../models/Booking');
const Listing = require('../models/Listing');

// @POST /api/bookings
const createBooking = async (req, res) => {
  try {
    const { listingId, checkIn, checkOut, guests, message } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found.' });
    if (!listing.isAvailable) return res.status(400).json({ success: false, message: 'Listing is unavailable.' });

    if (listing.host.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot book your own listing.' });
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));

    if (nights < 1) return res.status(400).json({ success: false, message: 'Invalid dates.' });

    const totalPrice = listing.price * nights;

    const booking = await Booking.create({
      listing: listingId,
      guest: req.user._id,
      host: listing.host,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      guests: parseInt(guests),
      totalPrice,
      message: message || '',
    });

    await booking.populate([
      { path: 'listing', select: 'title images location price' },
      { path: 'guest', select: 'name email avatar' },
    ]);

    res.status(201).json({ success: true, booking });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @GET /api/bookings/my-bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.user._id })
      .populate('listing', 'title images location price')
      .populate('host', 'name avatar email')
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @GET /api/bookings/host-bookings
const getHostBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ host: req.user._id })
      .populate('listing', 'title images location price')
      .populate('guest', 'name avatar email')
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @PUT /api/bookings/:id/status
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

    const isHost = booking.host.toString() === req.user._id.toString();
    const isGuest = booking.guest.toString() === req.user._id.toString();

    if (!isHost && !isGuest) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    if (isHost && !['confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Hosts can only confirm or cancel.' });
    }

    if (isGuest && status !== 'cancelled') {
      return res.status(400).json({ success: false, message: 'Guests can only cancel.' });
    }

    booking.status = status;
    await booking.save();

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @GET /api/bookings/:id
const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('listing', 'title images location price amenities')
      .populate('guest', 'name avatar email')
      .populate('host', 'name avatar email');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

    const isAuthorized =
      booking.guest._id.toString() === req.user._id.toString() ||
      booking.host._id.toString() === req.user._id.toString();

    if (!isAuthorized) return res.status(403).json({ success: false, message: 'Not authorized.' });

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createBooking, getMyBookings, getHostBookings, updateBookingStatus, getBooking };
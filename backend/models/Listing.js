const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be at least $1'],
    },
    location: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, default: '' },
      country: { type: String, required: true },
      coordinates: {
        lat: { type: Number, default: 0 },
        lng: { type: Number, default: 0 },
      },
    },
    images: [
      {
        url: { type: String, required: true },
        caption: { type: String, default: '' },
      },
    ],
    amenities: [
      {
        type: String,
        enum: [
          'WiFi',
          'Kitchen',
          'Parking',
          'Air Conditioning',
          'Heating',
          'Washer',
          'Dryer',
          'TV',
          'Pool',
          'Hot Tub',
          'Gym',
          'Pet Friendly',
          'Smoking Allowed',
          'Balcony',
          'Fireplace',
          'Beach Access',
          'Mountain View',
          'City View',
        ],
      },
    ],
    propertyType: {
      type: String,
      enum: ['Apartment', 'House', 'Villa', 'Cabin', 'Studio', 'Loft', 'Cottage', 'Resort'],
      required: true,
    },
    guests: { type: Number, required: true, min: 1 },
    bedrooms: { type: Number, required: true, min: 0 },
    bathrooms: { type: Number, required: true, min: 1 },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ratings: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    unavailableDates: [{ type: Date }],
  },
  { timestamps: true }
);

// Text index for search
listingSchema.index({
  title: 'text',
  description: 'text',
  'location.city': 'text',
  'location.country': 'text',
});

module.exports = mongoose.model('Listing', listingSchema);
const Booking = require("../models/booking");
const Listing = require("../models/listing");

const DAY = 24 * 60 * 60 * 1000;

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString().slice(0, 10) === value ? date : null;
}

function getNights(checkIn, checkOut) {
  return Math.round((checkOut - checkIn) / DAY);
}

async function hasDateConflict(listingId, checkIn, checkOut, excludeId = null) {
  const now = new Date();

  const query = {
    listing: listingId,
    status: { $in: ["Pending", "Confirmed"] },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
    $or: [
      { status: "Confirmed" },
      { status: "Pending", expiresAt: { $gt: now } },
    ],
  };

  if (excludeId) query._id = { $ne: excludeId };

  return Booking.exists(query);
}

// Guest: submit a booking request
module.exports.create = async (req, res) => {
  const listing = await Listing.findById(req.params.listingId);

  if (!listing) {
    req.flash("error", "Property not found.");
    return res.redirect("/listings");
  }

  if (listing.owner && listing.owner.equals(req.user._id)) {
    req.flash("error", "You cannot book your own property.");
    return res.redirect(`/listings/${listing._id}`);
  }

  const checkIn = parseDate(req.body.checkIn);
  const checkOut = parseDate(req.body.checkOut);
  const guests = Number(req.body.guests);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (!checkIn || !checkOut || checkIn < today || checkOut <= checkIn) {
    req.flash("error", "Please choose valid check-in and check-out dates.");
    return res.redirect(`/listings/${listing._id}`);
  }

  if (
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > (listing.maxGuests || 2)
  ) {
    req.flash(
      "error",
      `This property allows up to ${listing.maxGuests || 2} guests.`,
    );
    return res.redirect(`/listings/${listing._id}`);
  }

  if (await hasDateConflict(listing._id, checkIn, checkOut)) {
    req.flash(
      "error",
      "Those dates are already requested or booked. Please choose different dates.",
    );
    return res.redirect(`/listings/${listing._id}`);
  }

  const nights = getNights(checkIn, checkOut);
  const pricePerNight = Number(listing.price);

  if (!Number.isFinite(pricePerNight) || pricePerNight < 0) {
    req.flash("error", "This property's price is not valid.");
    return res.redirect(`/listings/${listing._id}`);
  }

  const booking = await Booking.create({
    listing: listing._id,
    guest: req.user._id,
    host: listing.owner,
    checkIn,
    checkOut,
    guests,
    nights,
    pricePerNight,
    totalPrice: nights * pricePerNight,
  });

  req.flash("success", "Your booking request has been sent to the host.");
  res.redirect(`/bookings/${booking._id}`);
};

// Guest: view their own bookings
module.exports.guestBookings = async (req, res) => {
  const bookings = await Booking.find({ guest: req.user._id })
    .populate("listing")
    .populate("host", "username")
    .sort({ createdAt: -1 });

  res.render("bookings/guest", { bookings });
};

// Host: view requests for their properties
module.exports.hostBookings = async (req, res) => {
  const bookings = await Booking.find({ host: req.user._id })
    .populate("listing")
    .populate("guest", "username")
    .sort({ createdAt: -1 });

  res.render("bookings/host", { bookings });
};

// Guest or host: view one booking
module.exports.show = async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("listing")
    .populate("guest", "username")
    .populate("host", "username");

  if (!booking) {
    req.flash("error", "Booking not found.");
    return res.redirect("/bookings");
  }

  const isGuest = booking.guest._id.equals(req.user._id);
  const isHost = booking.host._id.equals(req.user._id);

  if (!isGuest && !isHost) {
    req.flash("error", "You are not allowed to view this booking.");
    return res.redirect("/listings");
  }

  res.render("bookings/show", { booking });
};

// Host: approve a request
module.exports.approve = async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    req.flash("error", "Booking not found.");
    return res.redirect("/bookings/host");
  }

  if (!booking.host.equals(req.user._id)) {
    req.flash("error", "Only the property's host can approve this request.");
    return res.redirect("/bookings/host");
  }

  if (booking.status !== "Pending" || booking.expiresAt <= new Date()) {
    req.flash("error", "This request is no longer pending.");
    return res.redirect("/bookings/host");
  }

  if (
    await hasDateConflict(
      booking.listing,
      booking.checkIn,
      booking.checkOut,
      booking._id,
    )
  ) {
    req.flash("error", "These dates now conflict with another booking.");
    return res.redirect("/bookings/host");
  }

  booking.status = "Confirmed";
  await booking.save();

  req.flash("success", "Booking confirmed.");
  res.redirect("/bookings/host");
};

// Host: decline a request
module.exports.decline = async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    req.flash("error", "Booking not found.");
    return res.redirect("/bookings/host");
  }

  if (!booking.host.equals(req.user._id)) {
    req.flash("error", "Only the property's host can decline this request.");
    return res.redirect("/bookings/host");
  }

  if (booking.status !== "Pending") {
    req.flash("error", "Only pending requests can be declined.");
    return res.redirect("/bookings/host");
  }

  booking.status = "Declined";
  await booking.save();

  req.flash("success", "Booking request declined.");
  res.redirect("/bookings/host");
};

// Guest: cancel a pending or confirmed booking
module.exports.cancel = async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    req.flash("error", "Booking not found.");
    return res.redirect("/bookings");
  }

  if (!booking.guest.equals(req.user._id)) {
    req.flash("error", "Only the guest can cancel this booking.");
    return res.redirect("/bookings");
  }

  if (!["Pending", "Confirmed"].includes(booking.status)) {
    req.flash("error", "This booking cannot be cancelled.");
    return res.redirect("/bookings");
  }

  booking.status = "Cancelled";
  await booking.save();

  req.flash("success", "Booking cancelled.");
  res.redirect("/bookings");
};

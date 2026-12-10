
const Booking = require("../models/booking.js");

module.exports.cancelBooking = async (req, res) => {
    const { bookingId } = req.params;

    // Find a booking belonging to the logged-in user
    const booking = await Booking.findOne({
        _id: bookingId,
        user: req.user._id,
    });

    if (!booking) {
        req.flash("error", "Booking not found.");
        return res.redirect("/listings/my-bookings");
    }

    // Only pending bookings can be cancelled
    if (booking.bookingStatus !== "pending") {
        req.flash(
            "error",
            "Only pending bookings can be cancelled."
        );
        return res.redirect("/listings/my-bookings");
    }

    // Update booking status in MongoDB
    booking.bookingStatus = "cancelled";
    await booking.save();

    req.flash("success", "Booking cancelled successfully!");
    res.redirect("/listings/my-bookings");
};

module.exports.showBooking = async (req, res) => {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({
        _id: bookingId,
        user: req.user._id,
    }).populate("listing");

    if (!booking) {
        req.flash("error", "Booking not found.");
        return res.redirect("/listings/my-bookings");
    }

    res.render("listings/bookingDetails.ejs", { booking });
};

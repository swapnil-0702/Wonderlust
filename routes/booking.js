const express = require("express");
const router = express.Router();

const { isLoggedIn } = require("../middleware.js");
const wrapAsync = require("../utils/wrapAsync.js");
const bookingController = require("../controllers/bookings.js");

// Redirect /bookings or /bookings/my-bookings to /listings/my-bookings
router.get(
    "/my-bookings",
    isLoggedIn,
    (req, res) => res.redirect("/listings/my-bookings")
);

router.get(
    "/",
    isLoggedIn,
    (req, res) => res.redirect("/listings/my-bookings")
);

// Cancel booking
router.post(
    "/:bookingId/cancel",
    isLoggedIn,
    wrapAsync(bookingController.cancelBooking)
);

// Show / redirect booking
router.get(
    "/:bookingId",
    isLoggedIn,
    wrapAsync(bookingController.showBooking)
);

module.exports = router;

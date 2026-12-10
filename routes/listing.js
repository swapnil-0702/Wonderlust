const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listings.js");
const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

// INDEX + CREATE
router.route("/").get(wrapAsync(listingController.index)).post(
  isLoggedIn,
  upload.single("listing[image]"), // ✅ CREATE image
  validateListing,
  wrapAsync(listingController.createListing),
);

// NEW
router.get("/new", isLoggedIn, listingController.renderNewForm);

// MY BOOKINGS
router.get(
  "/my-bookings",
  isLoggedIn,
  wrapAsync(listingController.myBookings),
);

// SHOW + UPDATE + DELETE
router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(
    isLoggedIn,
    isOwner,
    upload.single("listing[image]"), // ✅ UPDATE image (MOST IMPORTANT)
    validateListing,
    wrapAsync(listingController.updateListing),
  )
  .delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));

// EDIT
router.get(
  "/:id/edit",
  isLoggedIn,
  isOwner,
  wrapAsync(listingController.renderEditForm),
);

// BOOKING PAGE
router.get(
  "/:id/book",
  isLoggedIn,
  wrapAsync(listingController.renderBookingPage),
);

// SAVE BOOKING
router.post(
  "/:id/book",
  isLoggedIn,
  wrapAsync(listingController.createBooking),
);

module.exports = router;

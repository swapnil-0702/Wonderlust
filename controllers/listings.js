const Listing = require("../models/listing");
const Booking = require("../models/booking.js");

module.exports.index = async (req, res) => {
    const { search, category } = req.query;
    let allListings;

    if (search && search.trim() !== "") {
        allListings = await Listing.find({
            $or: [
                { location: { $regex: search.trim(), $options: "i" } },
                { title: { $regex: search.trim(), $options: "i" } },
                { country: { $regex: search.trim(), $options: "i" } }
            ]
        });
    } else if (category && category !== "all") {
        allListings = await Listing.find({
            $or: [
                { title: { $regex: category, $options: "i" } },
                { description: { $regex: category, $options: "i" } },
                { location: { $regex: category, $options: "i" } }
            ]
        });

        if (!allListings || allListings.length === 0) {
            allListings = await Listing.find({});
        }
    } else {
        allListings = await Listing.find({});
    }

    res.render("listings/index", { listings: allListings });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    const { id } = req.params;

    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: { path: "author" }
        })
        .populate("owner");

    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }

    res.render("listings/show.ejs", { listing });
};

module.exports.createListing = async (req, res) => {
    const { url, filename } = {
        url: req.file.path,
        filename: req.file.filename
    };

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.image = { url, filename };

    await newListing.save();

    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }

    let originalImageUrl = listing.image.url;
    originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250");

    res.render("listings/edit.ejs", { listing, originalImageUrl });
};

module.exports.updateListing = async (req, res) => {
    const { id } = req.params;

    const listing = await Listing.findByIdAndUpdate(
        id,
        { ...req.body.listing },
        { new: true }
    );

    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }

    if (req.file) {
        listing.image = {
            url: req.file.path,
            filename: req.file.filename
        };
        await listing.save();
    }

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);

    req.flash("success", "Listing deleted!");
    res.redirect("/listings");
};

module.exports.renderBookingPage = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id).populate("owner");

    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    if (listing.owner._id.equals(req.user._id)) {
        req.flash("error", "You cannot book your own listing!");
        return res.redirect(`/listings/${id}`);
    }

    res.render("listings/book.ejs", { listing });
};

module.exports.createBooking = async (req, res) => {
    const { id } = req.params;
    const { checkIn, checkOut, guests } = req.body;

    const listing = await Listing.findById(id).populate("owner");

    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    if (listing.owner._id.equals(req.user._id)) {
        req.flash("error", "You cannot book your own listing!");
        return res.redirect(`/listings/${id}`);
    }

    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (
        !checkIn ||
        !checkOut ||
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        start < today ||
        end <= start
    ) {
        req.flash("error", "Please select valid booking dates.");
        return res.redirect(`/listings/${id}/book`);
    }

    const guestCount = Number(guests);

    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 10) {
        req.flash("error", "Guest count must be between 1 and 10.");
        return res.redirect(`/listings/${id}/book`);
    }

    const nights =
        (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
            Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
        (1000 * 60 * 60 * 24);

    if (!Number.isInteger(nights) || nights < 1 || nights > 365) {
        req.flash("error", "Stay must be between 1 and 365 nights.");
        return res.redirect(`/listings/${id}/book`);
    }

    const subtotal = listing.price * nights;
    const serviceFee = Math.round(subtotal * 0.05);
    const totalPrice = subtotal + serviceFee;

    // Debug logs: verify the imported model and its create method.
    console.log("Booking:", typeof Booking);
    console.log("Booking.create:", typeof Booking.create);

    await Booking.create({
        listing: listing._id,
        user: req.user._id,
        checkIn: start,
        checkOut: end,
        guests: guestCount,
        totalPrice,
        bookingStatus: "pending",
        paymentStatus: "pending"
    });

    req.flash(
        "success",
        "Booking details saved! Payment is not completed yet."
    );

    res.redirect(`/listings/${id}`);
};

module.exports.myBookings = async (req, res) => {
    const bookings = await Booking.find({
        user: req.user._id
    })
    .populate("listing")
    .sort({ createdAt: -1 });

    res.render("listings/myBookings.ejs", { bookings });
};
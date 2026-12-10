/**
 * Wanderlust Booking Page – Client-Side Logic
 * --------------------------------------------
 * - Validates check-in / check-out dates
 * - Calculates number of nights
 * - Shows price breakdown using server-provided nightly price
 * - Manages guest counter (1–10)
 * - "Continue to Booking" button shows coming-soon notice
 */

(function () {
  "use strict";

  // ── DOM References ──────────────────────────────────────────────
  const checkinInput = document.getElementById("checkin-date");
  const checkoutInput = document.getElementById("checkout-date");
  const dateError = document.getElementById("date-error");
  const guestCount = document.getElementById("guest-count");
  const guestMinus = document.getElementById("guest-minus");
  const guestPlus = document.getElementById("guest-plus");

  const priceBreakdown = document.getElementById("price-breakdown");
  const bdNightlyPrice = document.getElementById("bd-nightly-price");
  const bdNumNights = document.getElementById("bd-num-nights");
  const bdNightsPlural = document.getElementById("bd-nights-plural");
  const bdSubtotal = document.getElementById("bd-subtotal");
  const bdServiceFee = document.getElementById("bd-service-fee");
  const bdTotal = document.getElementById("bd-total");

  const proceedBtn = document.getElementById("proceed-btn");
  const proceedNotice = document.getElementById("proceed-notice");

  // ── Constants ───────────────────────────────────────────────────
  const NIGHTLY_PRICE = window.bookingListingPrice; // from server
  const SERVICE_FEE_RATE = 0.05; // 5% service fee
  const MAX_GUESTS = 10;
  const MIN_GUESTS = 1;

  let guests = 1;

  // ── Set minimum date to today ───────────────────────────────────
  function todayISO() {
    const d = new Date();
    return d.toISOString().split("T")[0];
  }

  const today = todayISO();
  checkinInput.setAttribute("min", today);
  checkoutInput.setAttribute("min", today);

  // ── Date Validation & Price Calculation ─────────────────────────
  function validateAndCalculate() {
    const checkin = checkinInput.value;
    const checkout = checkoutInput.value;

    // Reset
    dateError.style.display = "none";
    dateError.textContent = "";
    priceBreakdown.style.display = "none";
    proceedBtn.disabled = true;

    if (!checkin || !checkout) return;

    const ciDate = new Date(checkin);
    const coDate = new Date(checkout);
    const todayDate = new Date(today);

    // Validation: check-in must not be in the past
    if (ciDate < todayDate) {
      showError("Check-in date cannot be in the past.");
      return;
    }

    // Validation: check-out must be after check-in
    if (coDate <= ciDate) {
      showError("Check-out must be at least one day after check-in.");
      return;
    }

    // Calculate nights
    const diffMs = coDate - ciDate;
    const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (nights <= 0 || nights > 365) {
      showError("Please select a valid stay (1–365 nights).");
      return;
    }

    // Calculate pricing
    const subtotal = NIGHTLY_PRICE * nights;
    const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
    const total = subtotal + serviceFee;

    // Display breakdown
    bdNightlyPrice.textContent = NIGHTLY_PRICE.toLocaleString("en-IN");
    bdNumNights.textContent = nights;
    bdNightsPlural.textContent = nights === 1 ? "" : "s";
    bdSubtotal.textContent = subtotal.toLocaleString("en-IN");
    bdServiceFee.textContent = serviceFee.toLocaleString("en-IN");
    bdTotal.textContent = total.toLocaleString("en-IN");

    priceBreakdown.style.display = "block";
    proceedBtn.disabled = false;
  }

  function showError(msg) {
    dateError.textContent = msg;
    dateError.style.display = "block";
    priceBreakdown.style.display = "none";
    proceedBtn.disabled = true;
  }

  // When check-in changes, set checkout min to next day
  checkinInput.addEventListener("change", function () {
    if (this.value) {
      const nextDay = new Date(this.value);
      nextDay.setDate(nextDay.getDate() + 1);
      checkoutInput.setAttribute("min", nextDay.toISOString().split("T")[0]);

      // Auto-clear checkout if it's now invalid
      if (checkoutInput.value && new Date(checkoutInput.value) <= new Date(this.value)) {
        checkoutInput.value = "";
      }
    }
    validateAndCalculate();
  });

  checkoutInput.addEventListener("change", validateAndCalculate);

  // ── Guest Counter ───────────────────────────────────────────────
  function updateGuestButtons() {
    guestMinus.disabled = guests <= MIN_GUESTS;
    guestPlus.disabled = guests >= MAX_GUESTS;
    guestCount.textContent = guests;
  }

  guestMinus.addEventListener("click", function () {
    if (guests > MIN_GUESTS) {
      guests--;
      updateGuestButtons();
    }
  });

  guestPlus.addEventListener("click", function () {
    if (guests < MAX_GUESTS) {
      guests++;
      updateGuestButtons();
    }
  });

  // ── Proceed Button ──────────────────────────────────────────────

  // ── Submit Booking to Backend ────────────────────────────────
  proceedBtn.addEventListener("click", function () {
    const checkIn = checkinInput.value;
    const checkOut = checkoutInput.value;

    if (!checkIn || !checkOut) {
      showError("Please select check-in and check-out dates.");
      return;
    }

    const form = document.createElement("form");
    form.method = "POST";
    form.action = window.location.pathname;

    const bookingData = {
      checkIn: checkIn,
      checkOut: checkOut,
      guests: guests
    };

    Object.entries(bookingData).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });

    document.body.appendChild(form);
    proceedBtn.disabled = true;
    form.submit();
  });

})();

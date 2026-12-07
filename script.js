// Replace this with the counsellor's WhatsApp number before publishing.
// Use country code + number, without +, spaces, or leading 0. Example format: 2547XXXXXXXX
const COUNSELLOR_WHATSAPP = "2547XXXXXXXX";

const form = document.querySelector("#appointment-form");
const message = document.querySelector("#form-message");
const contactLink = document.querySelector("#contact-whatsapp");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

document.querySelector("#year").textContent = new Date().getFullYear();

menuToggle.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

nav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

function whatsappUrl(text = "Hello, I would like to ask about counselling appointments.") {
  return `https://wa.me/${COUNSELLOR_WHATSAPP}?text=${encodeURIComponent(text)}`;
}


if (contactLink) {
  contactLink.addEventListener("click", event => {
    if (COUNSELLOR_WHATSAPP.includes("X")) {
      event.preventDefault();
      message.textContent =
        "The counsellor's WhatsApp number will be added before launch.";

      document.querySelector("#appointment").scrollIntoView({
        behavior: "smooth"
      });

      return;
    }

    contactLink.href = whatsappUrl();
  });
}


const dateInput = document.querySelector("#appointment-date");
const timeSelect = document.querySelector("#appointment-time");
const submitButton = form.querySelector('button[type="submit"]');

// Use the local backend while testing
const BOOKING_API = "https://thrive-booking-backend.onrender.com";

function getLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

dateInput.min = getLocalDateString();

dateInput.addEventListener("change", async () => {
  const date = dateInput.value;

  timeSelect.replaceChildren();
  timeSelect.disabled = true;

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Loading available times...";
  timeSelect.appendChild(placeholder);

  if (!date) {
    placeholder.textContent = "Select a date first";
    return;
  }

  message.textContent = "";

  try {
    const response = await fetch(
      `${BOOKING_API}/api/availability?date=${encodeURIComponent(date)}`
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Could not load availability.");
    }

    timeSelect.replaceChildren();

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "Choose an available time";
    timeSelect.appendChild(firstOption);

    const availableSlots = result.slots.filter(slot => slot.available);

    availableSlots.forEach(slot => {
      const option = document.createElement("option");
      option.value = slot.time;
      option.textContent = slot.time;
      timeSelect.appendChild(option);
    });

    if (availableSlots.length === 0) {
      firstOption.textContent = "No available times for this date";
      message.textContent = "Please choose another date.";
      timeSelect.disabled = true;
    } else {
      timeSelect.disabled = false;
    }

  } catch (error) {
    console.error("Availability error:", error.message);

    timeSelect.replaceChildren();

    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Could not load times";
    timeSelect.appendChild(option);

    message.textContent =
      "We couldn't load appointment times. Please try again.";
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!form.reportValidity()) {
    return;
  }

  const data = new FormData(form);

  const booking = {
    name: String(data.get("name")).trim(),
    phone: String(data.get("phone")).trim(),
    email: String(data.get("email")).trim(),
    service: String(data.get("service")).trim(),
    date: String(data.get("date")).trim(),
    time: String(data.get("time")).trim()
  };

  if (!booking.time) {
    message.textContent = "Please choose an available appointment time.";
    return;
  }

  submitButton.disabled = true;
  message.textContent = "Submitting your appointment...";

  try {
    const response = await fetch(`${BOOKING_API}/api/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(booking)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "We couldn't complete your booking."
      );
    }

    message.textContent =
      `Appointment confirmed! Your reference is ${result.booking.reference}.`;

    form.reset();
    dateInput.min = getLocalDateString();

    timeSelect.replaceChildren();

    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Select a date first";
    timeSelect.appendChild(option);
    timeSelect.disabled = true;

  } catch (error) {
    console.error("Booking error:", error.message);

    message.textContent =
      error.message.includes("already been booked")
        ? "That time was just booked by someone else. Please select another time."
        : "We couldn't complete your booking. Please try again.";
  } finally {
    submitButton.disabled = false;
  }
});

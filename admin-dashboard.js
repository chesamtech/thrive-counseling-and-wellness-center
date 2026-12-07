
import { initializeApp } from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signOut
} from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const API_URL = "https://thrive-booking-backend.onrender.com";

const statusElement = document.getElementById("appointments-status");
const appointmentsList = document.getElementById("appointments-list");
const signOutButton = document.getElementById("sign-out-button");

const totalElement = document.getElementById("total-appointments");
const confirmedElement = document.getElementById("confirmed-appointments");
const otherElement = document.getElementById("other-appointments");

signOutButton.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "admin-login.html";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "admin-login.html";
    return;
  }

  try {
    const idToken = await user.getIdToken();

    const verificationResponse = await fetch(
      `${API_URL}/api/admin/me`,
      {
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      }
    );

    if (!verificationResponse.ok) {
      throw new Error("Administrator access could not be verified.");
    }

    statusElement.textContent = "Loading appointments...";

    const appointmentsResponse = await fetch(
      `${API_URL}/api/admin/appointments`,
      {
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      }
    );

    const data = await appointmentsResponse.json();

    if (!appointmentsResponse.ok) {
      throw new Error("Could not load appointments.");
    }

    const appointments = data.appointments || [];

    totalElement.textContent = appointments.length;

    const confirmedCount = appointments.filter(
      appointment => appointment.status === "confirmed"
    ).length;

    confirmedElement.textContent = confirmedCount;
    otherElement.textContent = appointments.length - confirmedCount;

    // Create appointment search and filter controls.
    const toolbar = document.createElement("div");
    toolbar.className = "appointment-filters";

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.placeholder = "Search client name or booking reference...";
    searchInput.setAttribute("aria-label", "Search appointments");

    const filterSelect = document.createElement("select");
    filterSelect.setAttribute("aria-label", "Filter appointments");

    const filters = [
      { value: "all", label: "All appointments" },
      { value: "upcoming", label: "Upcoming" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" }
    ];

    filters.forEach((filter) => {
      const option = document.createElement("option");
      option.value = filter.value;
      option.textContent = filter.label;
      filterSelect.appendChild(option);
    });

    toolbar.append(searchInput, filterSelect);

    appointmentsList.parentElement.insertBefore(
      toolbar,
      appointmentsList
    );

    function getAppointmentDateTime(appointment) {
      return new Date(
        `${appointment.date}T${appointment.time}:00+03:00`
      );
    }

    function renderAppointments() {
      const selectedFilter = filterSelect.value;
      const searchTerm = searchInput.value.trim().toLowerCase();
      const now = Date.now();

      const filteredAppointments = appointments.filter((appointment) => {
        const appointmentDateTime =
          getAppointmentDateTime(appointment).getTime();

        const clientName =
          appointment.client?.name || "";

        const bookingReference =
          appointment.bookingReference || "";

        const matchesSearch =
          clientName.toLowerCase().includes(searchTerm) ||
          bookingReference.toLowerCase().includes(searchTerm);

        let matchesFilter = true;

        if (selectedFilter === "upcoming") {
          matchesFilter =
            appointment.status === "confirmed" &&
            appointmentDateTime > now;
        }

        if (selectedFilter === "completed") {
          matchesFilter = appointment.status === "completed";
        }

        if (selectedFilter === "cancelled") {
          matchesFilter = appointment.status === "cancelled";
        }

        return matchesSearch && matchesFilter;
      });

      appointmentsList.replaceChildren();

      statusElement.textContent =
        `Showing ${filteredAppointments.length} of ${appointments.length} appointment(s).`;

      if (filteredAppointments.length === 0) {
        statusElement.textContent = "No matching appointments found.";
        return;
      }

      filteredAppointments.forEach((appointment) => {
        const card = document.createElement("article");
        card.className = "appointment-card";

        const heading = document.createElement("h3");
        heading.textContent =
          `${appointment.client?.name || "Client"} — ${appointment.service}`;

        const date = document.createElement("p");
        date.textContent = `Date: ${appointment.date}`;

        const time = document.createElement("p");
        time.textContent = `Time: ${appointment.time}`;

        const reference = document.createElement("p");
        reference.textContent =
          `Reference: ${appointment.bookingReference}`;

        const status = document.createElement("p");
        status.textContent = "Status: ";

        const statusLabel = document.createElement("span");
        statusLabel.className = "status-label";
        statusLabel.textContent = appointment.status || "Unknown";

        status.appendChild(statusLabel);

        card.append(heading, date, time, reference, status);
        // Display the client's contact details.
        const phone = String(appointment.client?.phone || "").trim();
        const email = String(appointment.client?.email || "").trim();

        const contactSection = document.createElement("div");
        contactSection.className = "client-contact";

        const contactHeading = document.createElement("h4");
        contactHeading.textContent = "Client Contact";

        contactSection.appendChild(contactHeading);

        if (phone) {
          const phoneDigits = phone.replace(/\D/g, "");

          const phoneText = document.createElement("p");
          phoneText.textContent = `Phone: ${phone}`;

          const callLink = document.createElement("a");
          callLink.href = `tel:${phoneDigits}`;
          callLink.textContent = "Call client";
          callLink.className = "button";

          contactSection.append(phoneText, callLink);

          // Convert Kenyan numbers to WhatsApp format.
          let whatsappNumber = phoneDigits;

          if (whatsappNumber.startsWith("0")) {
            whatsappNumber = "254" + whatsappNumber.substring(1);
          } else if (whatsappNumber.length === 9) {
            whatsappNumber = "254" + whatsappNumber;
          }

          if (/^254[17]\d{8}$/.test(whatsappNumber)) {
            const whatsappLink = document.createElement("a");
            whatsappLink.href = `https://wa.me/${whatsappNumber}`;
            whatsappLink.target = "_blank";
            whatsappLink.rel = "noopener noreferrer";
            whatsappLink.textContent = "Chat on WhatsApp";
            whatsappLink.className = "button";

            contactSection.appendChild(whatsappLink);
          }
        }

        if (email) {
          const emailLink = document.createElement("a");
          emailLink.href = `mailto:${email}`;
          emailLink.textContent = `Email: ${email}`;

          contactSection.appendChild(emailLink);
        }

        if (!phone && !email) {
          const unavailable = document.createElement("p");
          unavailable.textContent = "Contact details unavailable.";
          contactSection.appendChild(unavailable);
        }

        card.appendChild(contactSection);
        const appointmentDateTime =
          getAppointmentDateTime(appointment);

        const hoursUntilAppointment =
          (appointmentDateTime.getTime() - Date.now()) /
          (60 * 60 * 1000);

        // Cancellation is available only at least 24 hours in advance.
        if (
          appointment.status === "confirmed" &&
          hoursUntilAppointment >= 24
        ) {
          const cancelButton = document.createElement("button");
          cancelButton.type = "button";
          cancelButton.className = "button";
          cancelButton.textContent = "Cancel appointment";

          cancelButton.addEventListener("click", async () => {
            const confirmed = window.confirm(
              `Cancel appointment ${appointment.bookingReference} for ${appointment.client?.name || "this client"}?`
            );

            if (!confirmed) return;

            cancelButton.disabled = true;
            cancelButton.textContent = "Cancelling...";

            try {
              const cancelResponse = await fetch(
                `${API_URL}/api/admin/appointments/${encodeURIComponent(appointment.id)}/cancel`,
                {
                  method: "PATCH",
                  headers: {
                    Authorization: `Bearer ${idToken}`
                  }
                }
              );

              const cancelResult = await cancelResponse.json();

              if (!cancelResponse.ok) {
                throw new Error(
                  cancelResult.message || "Could not cancel appointment."
                );
              }

              window.alert("Appointment cancelled successfully.");
              window.location.reload();

            } catch (error) {
              window.alert(error.message);
              cancelButton.disabled = false;
              cancelButton.textContent = "Cancel appointment";
            }
          });

          card.appendChild(cancelButton);
        }

        // Completion is available only after the scheduled appointment time.
        if (
          appointment.status === "confirmed" &&
          appointmentDateTime.getTime() <= Date.now()
        ) {
          const completeButton = document.createElement("button");
          completeButton.type = "button";
          completeButton.className = "button";
          completeButton.textContent = "Mark as Completed";

          completeButton.addEventListener("click", async () => {
            const confirmed = window.confirm(
              `Mark appointment ${appointment.bookingReference} as completed?`
            );

            if (!confirmed) return;

            completeButton.disabled = true;
            completeButton.textContent = "Updating...";

            try {
              const completeResponse = await fetch(
                `${API_URL}/api/admin/appointments/${encodeURIComponent(appointment.id)}/complete`,
                {
                  method: "PATCH",
                  headers: {
                    Authorization: `Bearer ${idToken}`
                  }
                }
              );

              const completeResult = await completeResponse.json();

              if (!completeResponse.ok) {
                throw new Error(
                  completeResult.message || "Could not complete appointment."
                );
              }

              window.alert("Appointment marked as completed.");
              window.location.reload();

            } catch (error) {
              window.alert(error.message);
              completeButton.disabled = false;
              completeButton.textContent = "Mark as Completed";
            }
          });

          card.appendChild(completeButton);
        }

        appointmentsList.appendChild(card);
      });
    }

    // Update the appointment list whenever the controls change.
    filterSelect.addEventListener("change", renderAppointments);
    searchInput.addEventListener("input", renderAppointments);

    renderAppointments();

  } catch (error) {
    console.error("Dashboard error:", error);

    statusElement.textContent =
      "Unable to load the dashboard. Please sign in again.";
  }
});

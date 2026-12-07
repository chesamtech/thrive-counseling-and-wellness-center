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

    const verification = await verificationResponse.json();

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

    appointmentsList.replaceChildren();

    if (appointments.length === 0) {
      statusElement.textContent = "No appointments found.";
      return;
    }

    statusElement.textContent =
      `Showing ${appointments.length} appointment(s).`;

    appointments.forEach((appointment) => {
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
      status.innerHTML = "Status: ";

      const statusLabel = document.createElement("span");
      statusLabel.className = "status-label";
      statusLabel.textContent = appointment.status || "Unknown";

      status.appendChild(statusLabel);

            card.append(heading, date, time, reference, status);

      if (appointment.status === "confirmed") {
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
                const appointmentDateTime = new Date(
          `${appointment.date}T${appointment.time}:00+03:00`
        );

        if (appointmentDateTime.getTime() <= Date.now()) {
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
      }

      appointmentsList.appendChild(card);
    });

  } catch (error) {
    console.error("Dashboard error:", error);

    statusElement.textContent =
      "Unable to load the dashboard. Please sign in again.";
  }
});

import { useEffect, useState } from "react";
import "./App.css";

const EMPTY_SERVICE = {
  name: "",
  price: "",
  durationMinutes: "30",
};

const EMPTY_APPOINTMENT = {
  customerName: "",
  serviceId: "",
  stylist: "",
  date: "2026-12-20",
  timeSlot: "10:00 AM",
  notes: "",
};

export default function App() {
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [summary, setSummary] = useState(null);

  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);
  const [appointmentForm, setAppointmentForm] = useState(EMPTY_APPOINTMENT);

  const [banner, setBanner] = useState(null); // { type: 'error' | 'success' | 'conflict', text: string }
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [svcRes, apptRes, sumRes] = await Promise.all([
        fetch("/api/services"),
        fetch("/api/appointments"),
        fetch("/api/appointments/summary"),
      ]);

      const [svcData, apptData, sumData] = await Promise.all([
        svcRes.json(),
        apptRes.json(),
        sumRes.json(),
      ]);

      const serviceList = svcData.data || [];
      setServices(serviceList);
      setAppointments(apptData.data || []);
      setSummary(sumData.summary || null);

      setAppointmentForm((prev) => ({
        ...prev,
        serviceId: prev.serviceId || serviceList[0]?._id || "",
      }));
    } catch {
      setBanner({
        type: "error",
        text: "Could not reach backend API. Check that port 5000 is running.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateService(e) {
    e.preventDefault();
    setBanner(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: serviceForm.name.trim(),
          price: Number(serviceForm.price),
          durationMinutes: Number(serviceForm.durationMinutes),
        }),
      });
      const payload = await res.json();

      if (!res.ok) {
        setBanner({ type: "error", text: payload.message || "Failed to add service." });
        return;
      }

      setServiceForm(EMPTY_SERVICE);
      setBanner({ type: "success", text: `Service "${payload.data?.name || "added"}" created.` });
      await loadAll();
    } catch {
      setBanner({ type: "error", text: "Network error while creating service." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateAppointment(e) {
    e.preventDefault();
    setBanner(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: appointmentForm.customerName.trim(),
          serviceId: appointmentForm.serviceId,
          stylist: appointmentForm.stylist.trim(),
          date: appointmentForm.date,
          timeSlot: appointmentForm.timeSlot.trim(),
          notes: appointmentForm.notes.trim(),
        }),
      });
      const payload = await res.json();

      if (res.status === 409) {
        setBanner({
          type: "conflict",
          text: payload.message || "Slot conflict: stylist is already booked.",
        });
        return;
      }

      if (!res.ok) {
        setBanner({
          type: "error",
          text: payload.message || "Could not book appointment.",
        });
        return;
      }

      setAppointmentForm((prev) => ({
        ...EMPTY_APPOINTMENT,
        serviceId: prev.serviceId,
        date: prev.date,
      }));
      setBanner({ type: "success", text: "Appointment booked." });
      await loadAll();
    } catch {
      setBanner({ type: "error", text: "Network error while booking appointment." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, status) {
    setBanner(null);
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (res.ok || res.status === 204) {
      setBanner({ type: "success", text: `Status updated to ${status}.` });
      await loadAll();
    } else {
      const payload = await res.json().catch(() => ({}));
      setBanner({ type: "error", text: payload.message || "Update failed." });
    }
  }

  async function handleDeleteAppointment(id) {
    setBanner(null);
    const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    if (res.ok || res.status === 204) {
      setBanner({ type: "success", text: "Appointment deleted." });
      await loadAll();
    }
  }

  return (
    <main style={{ maxWidth: 960, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <div>
          <h1 style={{ margin: 0 }}>SalonPro</h1>
          <p style={{ margin: "4px 0 0", opacity: 0.75 }}>Services, Appointments &amp; Conflict Guard</p>
        </div>
        <button type="button" onClick={loadAll} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {banner && (
        <div
          role="alert"
          style={{
            marginTop: 16,
            padding: "12px 14px",
            borderRadius: 8,
            border: "1px solid currentColor",
            background:
              banner.type === "conflict"
                ? "#fff3cd"
                : banner.type === "error"
                ? "#fdecea"
                : "#edf7ed",
            color:
              banner.type === "conflict"
                ? "#664d03"
                : banner.type === "error"
                ? "#842029"
                : "#0f5132",
          }}
        >
          <strong>{banner.type === "conflict" ? "409 Conflict: " : ""}</strong>
          {banner.text}
        </div>
      )}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 16 }}>
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Appointments</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{summary?.totalAppointments ?? 0}</div>
        </div>
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Revenue</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>₹{summary?.totalRevenue ?? 0}</div>
        </div>
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Active Services</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{services.length}</div>
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 24 }}>
        <form onSubmit={handleCreateService} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <h2 style={{ marginTop: 0 }}>Add Service</h2>
          <div style={{ display: "grid", gap: 10 }}>
            <input
              placeholder="Service name (e.g. Haircut)"
              value={serviceForm.name}
              onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
              required
            />
            <input
              type="number"
              min="1"
              placeholder="Price (INR)"
              value={serviceForm.price}
              onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
              required
            />
            <input
              type="number"
              min="1"
              placeholder="Duration (minutes)"
              value={serviceForm.durationMinutes}
              onChange={(e) => setServiceForm({ ...serviceForm, durationMinutes: e.target.value })}
              required
            />
            <button type="submit" disabled={submitting}>Create Service</button>
          </div>
        </form>

        <form onSubmit={handleCreateAppointment} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <h2 style={{ marginTop: 0 }}>Book Appointment</h2>
          <div style={{ display: "grid", gap: 10 }}>
            <input
              placeholder="Customer name"
              value={appointmentForm.customerName}
              onChange={(e) => setAppointmentForm({ ...appointmentForm, customerName: e.target.value })}
              required
            />
            <select
              value={appointmentForm.serviceId}
              onChange={(e) => setAppointmentForm({ ...appointmentForm, serviceId: e.target.value })}
              required
            >
              <option value="">Select service</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.durationMinutes}m · ₹{s.price})
                </option>
              ))}
            </select>
            <input
              placeholder="Stylist (e.g. Aarav)"
              value={appointmentForm.stylist}
              onChange={(e) => setAppointmentForm({ ...appointmentForm, stylist: e.target.value })}
              required
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input
                type="date"
                value={appointmentForm.date}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, date: e.target.value })}
                required
              />
              <input
                placeholder="Time slot (e.g. 10:00 AM)"
                value={appointmentForm.timeSlot}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, timeSlot: e.target.value })}
                required
              />
            </div>
            <input
              placeholder="Notes (optional)"
              value={appointmentForm.notes}
              onChange={(e) => setAppointmentForm({ ...appointmentForm, notes: e.target.value })}
            />
            <button type="submit" disabled={submitting || services.length === 0}>
              Book Slot
            </button>
          </div>
        </form>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>Appointments</h2>
        {appointments.length === 0 ? (
          <p style={{ opacity: 0.7 }}>No appointments yet.</p>
        ) : (
          <table width="100%" cellPadding="8" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>
                <th>Customer</th>
                <th>Service</th>
                <th>Stylist</th>
                <th>Date &amp; Slot</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const svcName =
                  typeof appt.serviceId === "object" ? appt.serviceId?.name : appt.serviceId;
                return (
                  <tr key={appt._id} style={{ borderBottom: "1px solid #eee" }}>
                    <td>{appt.customerName}</td>
                    <td>{svcName || "—"}</td>
                    <td>{appt.stylist}</td>
                    <td>{appt.formattedDate || appt.date} · {appt.timeSlot}</td>
                    <td>
                      <select
                        value={appt.status || "pending"}
                        onChange={(e) => handleStatusChange(appt._id, e.target.value)}
                      >
                        <option value="pending">pending</option>
                        <option value="confirmed">confirmed</option>
                        <option value="completed">completed</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                    <td>
                      <button type="button" onClick={() => handleDeleteAppointment(appt._id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
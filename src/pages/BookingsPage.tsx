import React, { useState } from 'react';
import { DoorOpen, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { useTimetable } from '../context/TimetableContext';
import { useAuth } from '../context/AuthContext';

interface Booking {
  id: string;
  roomName: string;
  timeSlot: string;
  purpose: string;
  requester: string;
  attendees: number;
  status: 'pending' | 'approved' | 'rejected';
}

export function BookingsPage() {
  const { rooms, timetable } = useTimetable();
  const { profile } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [roomName, setRoomName] = useState('303');
  const [timeSlot, setTimeSlot] = useState('10-11');
  const [purpose, setPurpose] = useState('');
  const [attendees, setAttendees] = useState(40);
  const [error, setError] = useState('');
  const [alternative, setAlternative] = useState('');

  function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setAlternative('');

    const selectedRoom = rooms.find((r) => r.name === roomName);
    if (!selectedRoom) return;

    if (attendees > selectedRoom.capacity) {
      setError(`Capacity exceeded: ${selectedRoom.name} holds max ${selectedRoom.capacity} students.`);
      const alt = rooms.find((r) => r.capacity >= attendees && r.free_periods.includes(timeSlot));
      if (alt) setAlternative(`Suggested alternative: ${alt.name} (capacity ${alt.capacity}) is free at ${timeSlot}.`);
      return;
    }

    const timetableConflict = timetable.some(
      (t) => t.room_name.toLowerCase() === roomName.toLowerCase() && t.time_slot === timeSlot
    );
    const bookingOverlap = bookings.some(
      (b) => b.roomName === roomName && b.timeSlot === timeSlot && b.status !== 'rejected'
    );

    if (timetableConflict || bookingOverlap) {
      setError(`Conflict: ${roomName} is already occupied at ${timeSlot}.`);
      const alt = rooms.find(
        (r) =>
          r.name !== roomName &&
          r.capacity >= attendees &&
          r.free_periods.includes(timeSlot) &&
          !timetable.some((t) => t.room_name === r.name && t.time_slot === timeSlot)
      );
      if (alt) setAlternative(`Suggested alternative: ${alt.name} is free at ${timeSlot}.`);
      return;
    }

    setBookings((prev) => [
      {
        id: `bk-${Date.now()}`,
        roomName,
        timeSlot,
        purpose: purpose.trim(),
        requester: profile?.full_name || 'Coordinator',
        attendees,
        status: 'pending',
      },
      ...prev,
    ]);
    setPurpose('');
  }

  function updateStatus(id: string, status: 'approved' | 'rejected') {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">
          Smart Classroom & Lab Booking
        </h1>
        <p className="text-sm text-[#464554] mt-1">
          Request rooms or labs with automatic capacity, timetable, and overlap conflict validation.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#D5D9E4] p-6 shadow-sm space-y-4">
        <h2 className="font-display text-base font-semibold text-[#0B1C30]">New Booking Request</h2>
        <form onSubmit={handleRequest} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            className="px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name} ({r.room_type}, cap {r.capacity})
              </option>
            ))}
          </select>

          <select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
            className="px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm font-mono-code"
          >
            <option value="10-11">10-11</option>
            <option value="11-12">11-12</option>
            <option value="12-1">12-1</option>
          </select>

          <input
            type="number"
            min={1}
            value={attendees}
            onChange={(e) => setAttendees(Number(e.target.value))}
            placeholder="Attendees"
            className="px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm"
          />

          <input
            type="text"
            required
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Purpose (e.g. Guest Lecture)"
            className="px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm"
          />

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white font-semibold text-sm"
          >
            Request Booking
          </button>
        </form>

        {error && (
          <div className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-xs font-medium space-y-1">
            <p>{error}</p>
            {alternative && <p className="font-semibold">{alternative}</p>}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[#0B1C30]">Booking History</h2>
        {bookings.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#D5D9E4] p-8 text-center text-sm text-[#464554]">
            <DoorOpen className="w-7 h-7 text-[#777586] mx-auto mb-2" />
            No room bookings requested yet.
          </div>
        ) : (
          bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-xl border border-[#D5D9E4] p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <p className="font-semibold text-sm text-[#0B1C30]">
                  {b.roomName} • <span className="font-mono-code">{b.timeSlot}</span> — {b.purpose}
                </p>
                <p className="text-xs text-[#464554]">
                  Requested by {b.requester} • {b.attendees} attendees
                </p>
              </div>
              <div className="flex items-center gap-2">
                {b.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, 'approved')}
                      className="px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-[#14532D] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-[#FFDAD6] text-[#93000A] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                      b.status === 'approved' ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FFDAD6] text-[#93000A]'
                    }`}
                  >
                    <Clock className="w-3 h-3" /> {b.status}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

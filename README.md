# Event Registration Counter 📌

A simple, single-page web application that tracks and displays event seating metrics, and allows users to process registration inputs to a database.

## Overview

This project demonstrates the ability to connect a frontend UI to a backend API and manage persistent data. Built with:

- **Backend**: Node.js (Express)
- **Frontend**: Vanilla JavaScript, HTML, CSS
- **Database**: SQLite
- **Testing**: Jest/Node.js built-in testing

## ✨ Features

### 1. **Live Status / Dashboard** 🎯
- Real-time event cards displaying all events
- **Capacity visualization** with progress bars
- **Color-coded status indicators**:
  - 🟢 **Green**: Available (< 90% capacity)
  - 🟡 **Amber**: Almost Full (90-99% capacity) - highlighted with amber background
  - 🔴 **Red**: Full (100% capacity) - highlighted with red background
- Responsive grid layout
- Smooth animations and hover effects

### 2. **Log Entry Form** 📝
- **Event selector dropdown** with current capacity info
- **Optional attendee note** field (0-500 characters)
- Real-time character counter
- **Register button** that submits via `POST /api/register`
- Validation before submission
- Auto-reset form after successful registration
- Real-time success/error feedback messages

### 3. **History Feed** 📋
- **Last 10 registrations** displayed from `GET /api/logs`
- **Auto-refresh every 5 seconds** for real-time updates
- **Immediate refresh** after new registration
- Detailed information: Event name, attendee note, formatted timestamp
- Smooth scroll and hover animations

### 4. **Additional Features**
- API health monitoring
- XSS protection with HTML escaping
- Comprehensive error handling
- Responsive design (Desktop, Tablet, Mobile)
- Input validation and sanitization
- Graceful degradation

## Project Structure

```
Event-Registration-counter-1/
├── package.json              # Node.js dependencies
├── server.js                 # Express.js backend API
├── test.js                   # Test suite
├── events.db                 # SQLite database (auto-generated)
├── .gitignore                # Git ignore rules
├── README.md                 # This file
└── public/
    ├── index.html            # Main HTML page
    ├── style.css             # Styling & responsive design
    └── script.js             # Frontend logic
```

## Database Schema

### Events Table
```sql
CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_name TEXT NOT NULL,
  max_capacity INTEGER NOT NULL CHECK (max_capacity > 0),
  registered_count INTEGER DEFAULT 0 CHECK (registered_count >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

### Registration Logs Table
```sql
CREATE TABLE registration_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL,
  attendee_note TEXT,
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
)
```

## API Endpoints

### 1. GET `/api/events`
Fetches all active events from the database

**Response (200 OK)**:
```json
[
  {
    "id": 1,
    "event_name": "Tech Conference 2026",
    "max_capacity": 100,
    "registered_count": 45,
    "created_at": "2026-06-19 18:03:32"
  },
  {
    "id": 2,
    "event_name": "Summer Networking Event",
    "max_capacity": 50,
    "registered_count": 48,
    "created_at": "2026-06-19 18:03:32"
  }
]
```

**Error (500)**:
```json
{
  "error": "Failed to fetch events",
  "details": "error message"
}
```

### 2. POST `/api/register`
Accepts a JSON payload and increments registered_count

**Request Body**:
```json
{
  "event_id": 1,
  "attendee_note": "Looking forward to attending!"
}
```

**Response (201 Created)**:
```json
{
  "success": true,
  "message": "Registration successful",
  "registration_id": 42
}
```

**Error (400 - Full Event)**:
```json
{
  "error": "Event is at full capacity",
  "current": 50,
  "max": 50
}
```

**Error (400 - Missing Field)**:
```json
{
  "error": "Valid event_id (number) is required"
}
```

**Error (404 - Event Not Found)**:
```json
{
  "error": "Event not found"
}
```

### 3. GET `/api/logs`
Fetches the last 10 registration records ordered by most recent

**Response (200 OK)**:
```json
[
  {
    "id": 1,
    "event_id": 1,
    "event_name": "Tech Conference 2026",
    "attendee_note": "Looking forward to attending!",
    "registered_at": "2026-06-19 18:05:22"
  }
]
```

**Error (500)**:
```json
{
  "error": "Failed to fetch logs",
  "details": "error message"
}
```

### 4. GET `/api/health`
Health check endpoint

**Response (200 OK)**:
```json
{
  "status": "OK",
  "message": "Event Registration Counter API is running",
  "timestamp": "2026-06-19T18:05:22.000Z"
}
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/r95520709-eng/Event-Registration-counter-1.git
   cd Event-Registration-counter-1
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```
   Output:
   ```
   🚀 Event Registration Counter API
   📍 Server running on http://localhost:3000
   📊 Dashboard: http://localhost:3000
   🔗 API Base: http://localhost:3000/api
   ```

4. **Open in browser**
   Navigate to `http://localhost:3000` and start registering for events!

## Usage

### Dashboard
- View all available events with real-time capacity indicators
- Events are color-coded based on capacity:
  - 🟢 Green: Less than 90% full
  - 🟡 Amber: 90-99% full
  - 🔴 Red: 100% full (at capacity)
- Live update every 5 seconds

### Register for Event
1. Select an event from the dropdown
2. (Optional) Enter a note about your attendance (max 500 characters)
3. Click "Register" to submit
4. See instant feedback with success or error message
5. Dashboard and history feed update automatically

### View History
- See the 10 most recent registrations in the history feed
- Automatically refreshes every 5 seconds
- Click "Refresh" button for manual refresh
- Each entry shows the event name, attendee note, and registration timestamp

## Testing

Run the comprehensive test suite:

```bash
# Start server in one terminal
npm start

# In another terminal, run tests
npm test
```

**Test Coverage**:
- ✅ API health check
- ✅ Fetch events endpoint
- ✅ Fetch logs endpoint
- ✅ Register for event (valid)
- ✅ Register with missing event_id
- ✅ Register for non-existent event
- ✅ Register with empty attendee note
- ✅ Logs response format
- ✅ Logs limit to 10 records
- ✅ Event data integrity
- ✅ Events array structure
- ✅ Invalid endpoint 404 error

**Test Results**:
```
✅ PASS: API Health Check
✅ PASS: Fetch Events - GET /api/events
✅ PASS: Fetch Logs - GET /api/logs
✅ PASS: Register for Event - POST /api/register (Valid)
✅ PASS: Register - Missing event_id
✅ PASS: Register - Non-existent event
✅ PASS: Register - Empty attendee note
✅ PASS: Logs - Response format
✅ PASS: Logs - Limit to 10 records
✅ PASS: Events - Data integrity
✅ PASS: Events - Array structure
✅ PASS: Invalid endpoint - 404 error

📊 Test Results:
   ✅ Passed: 12
   ❌ Failed: 0
   📈 Total: 12

🎉 All tests passed!
```

## Error Handling

- ✅ Event validation before registration
- ✅ Capacity checking to prevent over-registration
- ✅ User-friendly error messages
- ✅ Form validation (required fields, max length)
- ✅ XSS protection with HTML escaping
- ✅ SQL injection prevention (parameterized queries)
- ✅ Graceful API error handling
- ✅ Database connection error handling

## Liabilities & Security

### Addressed Security Concerns:
1. **XSS Prevention** - All user input is escaped before rendering
2. **SQL Injection Prevention** - Parameterized queries used throughout
3. **CORS Configuration** - Properly configured CORS headers
4. **Input Validation** - All inputs validated and sanitized
5. **Error Handling** - Comprehensive error handling without exposing sensitive details
6. **Data Integrity** - Database constraints and foreign keys

### Handled Liabilities:
1. **Event Full** - Cannot register when capacity is reached
2. **Invalid Data** - Proper type checking and validation
3. **Database Failures** - Error messages and graceful degradation
4. **Connection Issues** - API health monitoring and status display
5. **Concurrent Requests** - SQLite handles this automatically

## Browser Compatibility

- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers (iOS Safari, Chrome Android)

## Performance

- Lightweight frontend (< 50KB total)
- Efficient database queries with proper indexing
- Auto-refresh interval: 5 seconds
- Responsive design with smooth animations

## Future Enhancements

- User authentication and profiles
- Event creation/management dashboard
- Email notifications for registrations
- Advanced filtering and search
- Export registration data (CSV/PDF)
- Admin panel for event management
- QR code generation for events
- Seat assignment functionality
- Payment integration
- Waitlist management

## License

ISC

## Author

r95520709-eng

## Support

For issues or questions, please open an issue on GitHub.

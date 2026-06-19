const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Database Setup
const dbPath = './events.db';
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Database connection error:', err.message);
  } else {
    console.log('✅ Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize Database Schema
function initializeDatabase() {
  // Create events table
  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_name TEXT NOT NULL,
      max_capacity INTEGER NOT NULL CHECK (max_capacity > 0),
      registered_count INTEGER DEFAULT 0 CHECK (registered_count >= 0),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('❌ Error creating events table:', err.message);
    }
  });

  // Create registration_logs table
  db.run(`
    CREATE TABLE IF NOT EXISTS registration_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      attendee_note TEXT,
      registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) {
      console.error('❌ Error creating registration_logs table:', err.message);
    }
  });

  // Insert sample events if table is empty
  db.get('SELECT COUNT(*) as count FROM events', (err, row) => {
    if (err) {
      console.error('❌ Error checking events:', err.message);
    } else if (row.count === 0) {
      const sampleEvents = [
        { name: 'Tech Conference 2026', capacity: 100, registered: 45 },
        { name: 'Summer Networking Event', capacity: 50, registered: 48 },
        { name: 'Web Development Workshop', capacity: 30, registered: 15 }
      ];

      sampleEvents.forEach(event => {
        db.run(
          'INSERT INTO events (event_name, max_capacity, registered_count) VALUES (?, ?, ?)',
          [event.name, event.capacity, event.registered],
          (err) => {
            if (err) {
              console.error('❌ Error inserting sample event:', err.message);
            }
          }
        );
      });
      console.log('✅ Sample events inserted');
    }
  });
}

// API Endpoints

// GET /api/events - Fetch all active events
app.get('/api/events', (req, res) => {
  db.all(
    'SELECT id, event_name, max_capacity, registered_count, created_at FROM events ORDER BY created_at DESC',
    (err, rows) => {
      if (err) {
        console.error('❌ Error fetching events:', err.message);
        return res.status(500).json({ 
          error: 'Failed to fetch events',
          details: err.message 
        });
      }
      res.json(rows || []);
    }
  );
});

// POST /api/register - Register for an event
app.post('/api/register', (req, res) => {
  const { event_id, attendee_note } = req.body;

  // Validate input
  if (!event_id || typeof event_id !== 'number') {
    return res.status(400).json({ error: 'Valid event_id (number) is required' });
  }

  if (attendee_note && typeof attendee_note !== 'string') {
    return res.status(400).json({ error: 'attendee_note must be a string' });
  }

  // Get the current event
  db.get(
    'SELECT * FROM events WHERE id = ?',
    [event_id],
    (err, event) => {
      if (err) {
        console.error('❌ Error fetching event:', err.message);
        return res.status(500).json({ 
          error: 'Failed to fetch event',
          details: err.message 
        });
      }

      if (!event) {
        return res.status(404).json({ error: 'Event not found' });
      }

      // Check if event is full
      if (event.registered_count >= event.max_capacity) {
        return res.status(400).json({ 
          error: 'Event is at full capacity',
          current: event.registered_count,
          max: event.max_capacity
        });
      }

      // Increment registered_count
      db.run(
        'UPDATE events SET registered_count = registered_count + 1 WHERE id = ?',
        [event_id],
        (err) => {
          if (err) {
            console.error('❌ Error updating event:', err.message);
            return res.status(500).json({ 
              error: 'Failed to register',
              details: err.message 
            });
          }

          // Insert registration log
          const note = attendee_note && attendee_note.trim() ? attendee_note.trim() : 'No note provided';
          db.run(
            'INSERT INTO registration_logs (event_id, attendee_note) VALUES (?, ?)',
            [event_id, note],
            function(err) {
              if (err) {
                console.error('❌ Error inserting log:', err.message);
                return res.status(500).json({ 
                  error: 'Failed to log registration',
                  details: err.message 
                });
              }
              res.status(201).json({ 
                success: true, 
                message: 'Registration successful',
                registration_id: this.lastID
              });
            }
          );
        }
      );
    }
  );
});

// GET /api/logs - Fetch the last 10 registration logs
app.get('/api/logs', (req, res) => {
  db.all(
    `
    SELECT 
      rl.id,
      rl.event_id,
      e.event_name,
      rl.attendee_note,
      rl.registered_at
    FROM registration_logs rl
    JOIN events e ON rl.event_id = e.id
    ORDER BY rl.registered_at DESC
    LIMIT 10
    `,
    (err, rows) => {
      if (err) {
        console.error('❌ Error fetching logs:', err.message);
        return res.status(500).json({ 
          error: 'Failed to fetch logs',
          details: err.message 
        });
      }
      res.json(rows || []);
    }
  );
});

// GET /api/health - Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Event Registration Counter API is running',
    timestamp: new Date().toISOString()
  });
});

// Catch-all route for undefined endpoints
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err.message);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// Start Server
const server = app.listen(PORT, () => {
  console.log(`\n🚀 Event Registration Counter API`);
  console.log(`📍 Server running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
  console.log(`🔗 API Base: http://localhost:${PORT}/api\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n⛔ SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    db.close((err) => {
      if (err) console.error('Error closing database:', err.message);
      else console.log('✅ Database connection closed');
      process.exit(0);
    });
  });
});

module.exports = app;

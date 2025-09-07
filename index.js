const express = require('express');
const db = require('./database');
const app = express();
const port = 3000;

app.use(express.json());

app.post('/events', (req, res) => {
  const { college_id, name, type, date, description } = req.body;
  const sql = `INSERT INTO events (college_id, name, type, date, description) VALUES (?, ?, ?, ?, ?)`;
  db.run(sql, [college_id, name, type, date, description], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Event created successfully' });
  });
});

app.post('/students', (req, res) => {
  const { college_id, name, email } = req.body;
  const sql = `INSERT INTO students (college_id, name, email) VALUES (?, ?, ?)`;
  db.run(sql, [college_id, name, email], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Student created successfully' });
  });
});

app.post('/registrations', (req, res) => {
  const { event_id, student_id } = req.body;
  const sql = `INSERT INTO registrations (event_id, student_id) VALUES (?, ?)`;
  db.run(sql, [event_id, student_id], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Student already registered for this event' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Registration successful' });
  });
});

app.post('/attendance', (req, res) => {
  const { event_id, student_id } = req.body;
  const sql = `INSERT INTO attendance (event_id, student_id) VALUES (?, ?)`;
  db.run(sql, [event_id, student_id], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Attendance already marked for this student' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Attendance marked successfully' });
  });
});

app.post('/feedback', (req, res) => {
  const { event_id, student_id, rating, comments } = req.body;
  const sql = `INSERT INTO feedback (event_id, student_id, rating, comments) VALUES (?, ?, ?, ?)`;
  db.run(sql, [event_id, student_id, rating, comments], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Feedback already submitted for this event' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Feedback submitted successfully' });
  });
});


app.get('/reports/event-popularity', (req, res) => {
  const sql = `
    SELECT e.id, e.name, e.type, e.date, 
           COUNT(r.student_id) as registrations_count,
           COUNT(a.student_id) as attendance_count,
           IFNULL(AVG(f.rating), 0) as average_rating
    FROM events e
    LEFT JOIN registrations r ON e.id = r.event_id
    LEFT JOIN attendance a ON e.id = a.event_id
    LEFT JOIN feedback f ON e.id = f.event_id
    GROUP BY e.id
    ORDER BY registrations_count DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/reports/student-participation', (req, res) => {
  const sql = `
    SELECT s.id, s.name, s.email, 
           COUNT(DISTINCT r.event_id) as events_registered,
           COUNT(DISTINCT a.event_id) as events_attended
    FROM students s
    LEFT JOIN registrations r ON s.id = r.student_id
    LEFT JOIN attendance a ON s.id = a.student_id
    GROUP BY s.id
    ORDER BY events_attended DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/reports/top-active-students', (req, res) => {
  const sql = `
    SELECT s.id, s.name, s.email, 
           COUNT(a.event_id) as events_attended
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id
    GROUP BY s.id
    ORDER BY events_attended DESC
    LIMIT 3
  `;
  db.all(sql, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/reports/event-type/:type', (req, res) => {
  const { type } = req.params;
  const sql = `
    SELECT e.id, e.name, e.type, e.date, 
           COUNT(r.student_id) as registrations_count,
           COUNT(a.student_id) as attendance_count,
           IFNULL(AVG(f.rating), 0) as average_rating
    FROM events e
    LEFT JOIN registrations r ON e.id = r.event_id
    LEFT JOIN attendance a ON e.id = a.event_id
    LEFT JOIN feedback f ON e.id = f.event_id
    WHERE e.type = ?
    GROUP BY e.id
    ORDER BY registrations_count DESC
  `;
  db.all(sql, [type], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
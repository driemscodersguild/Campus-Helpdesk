-- Master seed data (docs/05 §4): 5 departments, 15 categories, 5 demo users.
-- Idempotent: safe to re-run. Demo password for ALL seeded accounts: Driems@2026
-- (real bcrypt hash generated with cost 10 — demo data only, per docs/05 §4)

INSERT INTO departments (id, name, description, email) VALUES
(1, 'Maintenance', 'Handles plumbing, classroom furniture, fans, lights, and AC', 'maintenance@driems.edu.in'),
(2, 'IT Department', 'Manages campus Wi-Fi, lab computers, servers, and projectors', 'ithelpdesk@driems.edu.in'),
(3, 'Admin Office', 'Student fee receipts, bonafide certificates, and identity cards', 'admin@driems.edu.in'),
(4, 'Electrical Maintenance', 'High-voltage lines, sub-stations, backup generators, and switches', 'electrical@driems.edu.in'),
(5, 'Safety & Campus Security', 'Fire safety, emergency hazards, CCTV, and physical security', 'safety@driems.edu.in')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, full_name, email, password_hash, role, department_id, phone_number) VALUES
(1, 'Prof. S. K. Nayak', 'hod@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'hod', NULL, '+919876543210'),
(2, 'Ramesh Kumar (Tech)', 'ramesh.it@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'staff', 2, '+919876543211'),
(3, 'Bikash Mohanty (Plumbing/AC)', 'bikash.maint@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'staff', 1, '+919876543212'),
(4, 'Anita Sahoo (Admin)', 'anita.admin@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'staff', 3, '+919876543213'),
(5, 'Aman Verma (Student)', 'aman.student@driems.edu.in', '$2b$10$JKNxsTrzE1bWS5LdMo4v/uqU5c1CD7Lsh2CQYuIRP037OM87ZPW7G', 'student', NULL, '+919876543214')
ON CONFLICT (id) DO NOTHING;

INSERT INTO ticket_categories (id, name, department_id, default_priority) VALUES
(1, 'Projector / AV System Malfunction', 2, 'HIGH'),
(2, 'Campus Wi-Fi / Internet Disconnected', 2, 'HIGH'),
(3, 'Lab PC Hardware / OS Boot Failure', 2, 'MEDIUM'),
(4, 'Lab Printer / Scanner Offline', 2, 'LOW'),
(5, 'Classroom AC / Cooling Failure', 1, 'MEDIUM'),
(6, 'Ceiling Fan / Tube Light Broken', 1, 'MEDIUM'),
(7, 'Restroom Water Tap Leaking / Clogged', 1, 'MEDIUM'),
(8, 'Door Lock / Window Glass Damaged', 1, 'LOW'),
(9, 'Classroom Desk / Bench Broken', 1, 'LOW'),
(10, 'Drinking Water Cooler Filter Issue', 1, 'MEDIUM'),
(11, 'Fee Payment Receipt Not Generated', 3, 'LOW'),
(12, 'Bonafide / Document Verification Delay', 3, 'LOW'),
(13, 'Student ID Card Replacement Request', 3, 'LOW'),
(14, 'Exposed Electrical Wire / Sparking Switch', 4, 'CRITICAL'),
(15, 'Fire Extinguisher / Emergency Exit Hazard', 5, 'CRITICAL')
ON CONFLICT (id) DO NOTHING;

-- Sync autoincrement sequences with explicit seed IDs
SELECT setval('departments_id_seq', (SELECT MAX(id) FROM departments));
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('ticket_categories_id_seq', (SELECT MAX(id) FROM ticket_categories));

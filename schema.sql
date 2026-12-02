CREATE TABLE jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,          -- Vakansiya nomi (masalan: Frontend dasturchi)
    company VARCHAR(100) NOT NULL,        -- Kompaniya nomi
    location VARCHAR(100),                -- Shahar yoki manzil
    job_type VARCHAR(50) NOT NULL,        -- Ish turi (typeFilter uchun: To'liq stavka, Masofaviy va h.k.)
    salary VARCHAR(80),                   -- Maosh (masalan: 5 000 000 - 8 000 000 so'm)
    description TEXT,                     -- Vakansiya haqida batafsil ma'lumot
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,                  -- Qaysi vakansiyaga ariza topshirilgani
    applicant_name VARCHAR(100) NOT NULL, -- Nomzodning ism-familiyasi
    phone VARCHAR(30) NOT NULL,           -- Telefon raqami
    message TEXT,                         -- Qo'shimcha xabar yoki rezyume havolasi
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);
INSERT INTO jobs (title, company, location, job_type, salary, description)
VALUES 
('Frontend dasturchi', 'TechUz', 'Toshkent', 'To''liq stavka', '6 000 000 so''m', 'HTML, CSS, JavaScript bilishi kerak.'),
('SMM mutaxassis', 'MediaGroup', 'Masofaviy', 'Masofaviy', '4 000 000 so''m', 'Ijtimoiy tarmoqlarni yuritish.');
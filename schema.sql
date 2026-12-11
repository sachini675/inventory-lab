CREATE DATABASE IF NOT EXISTS school_lab_inventory;
USE school_lab_inventory;

CREATE TABLE IF NOT EXISTS devices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    inventory_code VARCHAR(30) NOT NULL UNIQUE,
    device_type VARCHAR(50) NOT NULL,
    device_name VARCHAR(100) NOT NULL,
    brand VARCHAR(100),
    model VARCHAR(100),
    serial_number VARCHAR(100),
    location VARCHAR(100) DEFAULT 'Computer Lab 01',
    position_name VARCHAR(100),
    status ENUM('Working','Under Repair','Damaged','Missing') DEFAULT 'Working',
    item_condition ENUM('Excellent','Good','Fair','Poor') DEFAULT 'Good',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS maintenance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    device_id INT NOT NULL,
    problem TEXT NOT NULL,
    repair_action TEXT,
    cost DECIMAL(10,2) DEFAULT 0,
    reported_date DATE NOT NULL,
    completed_date DATE,
    status ENUM('Open','In Progress','Completed') DEFAULT 'Open',
    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
);

INSERT IGNORE INTO devices
(inventory_code, device_type, device_name, brand, model, location, position_name, status, item_condition)
VALUES
('PC-001','Computer','Desktop Computer','Dell','OptiPlex 3080','Computer Lab 01','Row 1 - Seat 1','Working','Good'),
('PC-002','Computer','Desktop Computer','HP','ProDesk 400','Computer Lab 01','Row 1 - Seat 2','Working','Good'),
('PC-003','Computer','Desktop Computer','Lenovo','ThinkCentre','Computer Lab 01','Row 1 - Seat 3','Working','Good'),
('PC-004','Computer','Desktop Computer','Dell','OptiPlex 3080','Computer Lab 01','Row 2 - Seat 1','Working','Good'),
('PC-005','Computer','Desktop Computer','HP','ProDesk 400','Computer Lab 01','Row 2 - Seat 2','Under Repair','Fair'),
('PC-006','Computer','Desktop Computer','Lenovo','ThinkCentre','Computer Lab 01','Row 2 - Seat 3','Working','Good'),
('MON-001','Monitor','LCD Monitor','Dell','22 inch','Computer Lab 01','Row 1 - Seat 1','Working','Good'),
('KEY-001','Keyboard','USB Keyboard','Logitech','K120','Computer Lab 01','Row 1 - Seat 1','Working','Good'),
('MOU-001','Mouse','USB Mouse','Logitech','M100','Computer Lab 01','Row 1 - Seat 1','Working','Good'),
('PRN-001','Printer','Laser Printer','HP','LaserJet','Computer Lab 01','Teacher Area','Under Repair','Fair'),
('PRO-001','Projector','LCD Projector','Epson','EB-X41','Computer Lab 01','Front','Working','Good'),
('UPS-001','UPS','UPS 1000VA','APC','1000VA','Computer Lab 01','Back','Working','Good'),
('SW-001','Network Switch','24-Port Switch','TP-Link','TL-SG1024','Computer Lab 01','Network Rack','Working','Good');

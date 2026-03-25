CREATE DATABASE IF NOT EXISTS cbtis149;
USE cbtis149;

-- Tablas de maestros y materias (Están perfectas)
CREATE TABLE IF NOT EXISTS maestros (
    maestro_id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100),
    ap_paterno VARCHAR(100),
    ap_materno VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS materias (
    materia_id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS clases (
    clase_id INT PRIMARY KEY AUTO_INCREMENT,
    maestro_id INT,
    materia_id INT,
    grado INT,
    grupo VARCHAR(10),
    turno VARCHAR(20),
    FOREIGN KEY (maestro_id) REFERENCES maestros(maestro_id),
    FOREIGN KEY (materia_id) REFERENCES materias(materia_id)
);

-- TABLA ESTUDIANTE (Corregida la coma en no_control)
CREATE TABLE IF NOT EXISTS estudiante (
    estudiante_id INT PRIMARY KEY AUTO_INCREMENT,
    no_control VARCHAR(20),  -- <-- Aquí faltaba la coma
    nombre VARCHAR(100),
    ap_paterno VARCHAR(100),
    ap_materno VARCHAR(100),
    grado INT,
    grupo VARCHAR(10),
    turno VARCHAR(20),
    huella_id VARCHAR(100),
    codigo_qr VARCHAR(255)
);

-- Tablas de asistencia (Están bien)
CREATE TABLE IF NOT EXISTS entrada_huella (
    entrada_id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    hora_entrada DATETIME,
    hora_salida DATETIME,
    FOREIGN KEY (estudiante_id) REFERENCES estudiante(estudiante_id)
);

CREATE TABLE IF NOT EXISTS asistencia_clase (
    asistencia_id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    clase_id INT,
    fecha DATETIME,
    presente BOOLEAN,
    FOREIGN KEY (estudiante_id) REFERENCES estudiante(estudiante_id),
    FOREIGN KEY (clase_id) REFERENCES clases(clase_id)
);

-- DATOS DE PRUEBA (Corregidos para que coincidan con las columnas)
INSERT INTO maestros (nombre, ap_paterno, ap_materno) VALUES ('Cañas', 'García', 'Zamudio');
INSERT INTO materias (nombre) VALUES ('Humanidades');
INSERT INTO clases (maestro_id, materia_id, grado, grupo, turno) VALUES (1, 1, 3, 'A', 'Matutino');

-- Insert de estudiante con todas sus columnas (No. Control, Nombre, Apellidos, etc.)
INSERT INTO estudiante (no_control, nombre, ap_paterno, ap_materno, grado, grupo, turno, huella_id, codigo_qr) 
VALUES ('2024001', 'Ana', 'Martínez', 'Ruiz', 3, 'A', 'Matutino', 'huella001', NULL);

-- 5. INSERT DE ASISTENCIA (Este es el que hace que el reporte funcione)
-- Usamos estudiante_id = 1 y clase_id = 1
INSERT INTO asistencia_clase (estudiante_id, clase_id, fecha, presente) 
VALUES (1, 1, NOW(), 1);

CREATE DATABASE IF NOT EXISTS cbtis149;
USE cbtis149;

CREATE TABLE maestros (
    maestro_id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100),
    ap_paterno VARCHAR(100),
    ap_materno VARCHAR(100)
);

CREATE TABLE materias (
    materia_id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100)
);

CREATE TABLE clases (
    clase_id INT PRIMARY KEY AUTO_INCREMENT,
    maestro_id INT,
    materia_id INT,
    grado INT,
    grupo VARCHAR(10),
    turno VARCHAR(20),
    FOREIGN KEY (maestro_id) REFERENCES maestros(maestro_id),
    FOREIGN KEY (materia_id) REFERENCES materias(materia_id)
);

CREATE TABLE estudiante (
    estudiante_id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100),
    ap_paterno VARCHAR(100),
    ap_materno VARCHAR(100),
    grado INT,
    grupo VARCHAR(10),
    turno VARCHAR(20),
    huella_id VARCHAR(100),
    codigo_qr VARCHAR(255)
);

CREATE TABLE entrada_huella (
    entrada_id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    hora_entrada DATETIME,
    hora_salida DATETIME,
    FOREIGN KEY (estudiante_id) REFERENCES estudiante(estudiante_id)
);

CREATE TABLE asistencia_clase (
    asistencia_id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    clase_id INT,
    fecha DATETIME,
    presente BOOLEAN,
    FOREIGN KEY (estudiante_id) REFERENCES estudiante(estudiante_id),
    FOREIGN KEY (clase_id) REFERENCES clases(clase_id)
);

-- Datos de prueba
INSERT INTO maestros VALUES (1, 'Cañas', 'García', 'Zamudio');
INSERT INTO materias VALUES (1, 'Humanidades');
INSERT INTO clases VALUES (1, 1, 1, 3, 'A', 'Matutino');
INSERT INTO estudiante VALUES (1, 'Ana', 'Martínez', 'Ruiz', 3, 'A', 'Matutino', 'huella001', NULL);
export type Categoria = '' | 'Alumnos' | 'Maestros' | 'Grupos';
export type Accion = '' | 'A' | 'C' | 'M' | 'E';

export interface AdminParams {
  nombre?: string;
  apellido_paterno?: string;
  apellido_materno?: string;
  numEmpleado?: string;
}
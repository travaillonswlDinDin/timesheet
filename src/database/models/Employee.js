const db = require('./connection');

class Employee {
  static async findAll() {
    const query = 'SELECT * FROM employees ORDER BY last_name, first_name';
    const result = await db.query(query);
    return result.rows;
  }

  static async findById(id) {
    const query = 'SELECT * FROM employees WHERE employee_id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM employees WHERE email = $1';
    const result = await db.query(query, [email]);
    return result.rows[0];
  }

  static async create(employeeData) {
    const {
      first_name,
      last_name,
      email,
      employee_number,
      hire_date,
      hourly_rate,
      department,
      manager_id
    } = employeeData;

    const query = `
      INSERT INTO employees (first_name, last_name, email, employee_number, hire_date, hourly_rate, department, manager_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const values = [first_name, last_name, email, employee_number, hire_date, hourly_rate, department, manager_id];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async update(id, employeeData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(employeeData)) {
      fields.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }

    values.push(id);
    const query = `
      UPDATE employees 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE employee_id = $${paramIndex}
      RETURNING *
    `;

    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM employees WHERE employee_id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async getSubordinates(managerId) {
    const query = 'SELECT * FROM employees WHERE manager_id = $1 ORDER BY last_name, first_name';
    const result = await db.query(query, [managerId]);
    return result.rows;
  }

  static async getSummary() {
    const query = 'SELECT * FROM employee_summary ORDER BY last_name, first_name';
    const result = await db.query(query);
    return result.rows;
  }
}

module.exports = Employee;

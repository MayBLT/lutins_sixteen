const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

// Lecture du schéma SQL
const schemaPath = path.join(__dirname, '..', '..', 'database', 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf8');

// Création des tables dans PostgreSQL
async function initializeDatabase() {
  try {
    await pool.query(schema);
    console.log('Base de données initialisée avec succès !');
  } catch (error) {
    console.error('Erreur lors de l’initialisation :', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initializeDatabase();
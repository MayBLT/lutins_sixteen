// Chargement des variables d'environnement
require('dotenv').config();

// Importation du client PostgreSQL
const { Pool } = require('pg');

// Configuration de la connexion à PostgreSQL
const dbConfig = process.env.DATABASE_URL
  ? {
      // Connexion à PostgreSQL hébergé sur Render
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false
      }
    }
  : {
      // Connexion à PostgreSQL en local
      user: process.env.DB_USER,
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      password: process.env.DB_PASSWORD,
      port: Number(process.env.DB_PORT)
    };

// Création du pool de connexions
const pool = new Pool(dbConfig);

// Vérification de la connexion à la base de données
pool.connect()
  .then(client => {
    console.log('Connexion à PostgreSQL réussie !');
    client.release();
  })
  .catch(error => {
    console.error('Erreur de connexion à PostgreSQL :', error.message);
  });

module.exports = pool;
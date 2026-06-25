const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const productService = require('./services/productService'); // Тук добавяме новия сервиз

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL връзка
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@recipe_database:5432/recipe_db'
});

// Настройки на Express
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- МАРШРУТИ ЗА СТРАНИЦИТЕ ---
app.get('/', (req, res) => res.render('index'));
app.get('/products', (req, res) => res.render('products'));
app.get('/recipes', (req, res) => res.render('recipes', { recipes: [] }));

// --- API МАРШРУТИ ЗА БАЗАТА ---
app.get('/api/ingredients', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM ingredients ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при извличане' });
  }
});

// ... (остави си останалите POST и DELETE маршрути за базата тук) ...

// --- НОВО: ОБЕДИНЕНО ТЪРСЕНЕ ЧРЕЗ СЕРВИЗА ---
app.get('/api/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) return res.json([]);
    
    // Всичката логика вече е изнесена в productService
    const products = await productService.searchAll(query);
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при търсенето' });
  }
});

app.listen(PORT, () => console.log(`Сървърът работи на порт ${PORT}`));

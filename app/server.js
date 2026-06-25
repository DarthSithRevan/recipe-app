const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const productService = require('./services/productService');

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

// --- API МАРШРУТИ ЗА БАЗАТА ДАННИ ---
app.get('/api/ingredients', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM ingredients ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при извличане' });
  }
});

app.post('/add-ingredient', async (req, res) => {
  const { name, protein, carbs, fat, calories } = req.body;
  try {
    await pool.query(
      'INSERT INTO ingredients (name, protein_100g, carbs_100g, fat_100g, calories_100g) VALUES ($1, $2, $3, $4, $5)',
      [name, protein, carbs, fat, calories]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при запис в базата' });
  }
});

app.delete('/delete-ingredient/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM ingredients WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при изтриване' });
  }
});

// --- ОБЕДИНЕНО ТЪРСЕНЕ ЧРЕЗ СЕРВИЗА ---
app.get('/api/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) return res.json([]);
    const products = await productService.searchAll(query);
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при търсенето' });
  }
});

app.listen(PORT, () => console.log(`Сървърът работи на порт ${PORT}`));

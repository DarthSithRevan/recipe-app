const express = require('express');
const { Pool } = require('pg');
const path = require('path');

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

// --- МАРШРУТИ ЗА СТРАНИЦИТЕ (ФРОНТЕНД) ---

app.get('/', (req, res) => {
  res.render('index');
});

app.get('/products', (req, res) => {
  res.render('products');
});

app.get('/recipes', (req, res) => {
  res.render('recipes', { recipes: [] });
});

// --- API МАРШРУТИ ЗА БАЗАТА ДАННИ ---

app.get('/api/ingredients', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM ingredients ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при извличане на съставките' });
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

// --- ВЪНШНО ИНТЕРНЕТ ТЪРСЕНЕ (С ВГРАДЕН FETCH - БЕЗ AXIOS) ---
app.get('/api/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) return res.json([]);

    const url = `https://bg.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1`;
    
    // Използваме вградения в Node.js fetch
    const resOpenFood = await fetch(url, {
      headers: { 'User-Agent': 'MacroBuilderApp - Node - Version 1.0' }
    });
    const data = await resOpenFood.json();
    
    const products = (data.products || []).slice(0, 5).map(p => ({
      name: p.product_name_bg || p.product_name || 'Неизвестен продукт',
      protein: parseFloat(p.nutriments?.proteins_100g || 0),
      carbs: parseFloat(p.nutriments?.carbohydrates_100g || 0),
      fat: parseFloat(p.nutriments?.fat_100g || 0),
      calories: Math.round(p.nutriments?.['energy-kcal_100g'] || 0)
    }));

    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при търсенето в интернет' });
  }
});

app.listen(PORT, () => {
  console.log(`Сървърът работи на порт ${PORT}`);
});
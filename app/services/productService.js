// services/productService.js

// Провайдър за Open Food Facts
async function searchOpenFoodFacts(query) {
    const url = `https://bg.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1`;
    try {
        const response = await fetch(url, { headers: { 'User-Agent': 'MacroBuilderApp/1.0' } });
        const data = await response.json();
        return (data.products || []).slice(0, 3).map(p => ({
            source: 'OpenFoodFacts',
            name: p.product_name_bg || p.product_name || 'Неизвестен',
            protein: parseFloat(p.nutriments?.proteins_100g || 0),
            carbs: parseFloat(p.nutriments?.carbohydrates_100g || 0),
            fat: parseFloat(p.nutriments?.fat_100g || 0),
            calories: Math.round(p.nutriments?.['energy-kcal_100g'] || 0)
        }));
    } catch (e) {
        console.error("OpenFoodFacts Error:", e);
        return [];
    }
}

// Тук лесно ще добавяш следващи API-та (например edamam, spoonacular и т.н.)
async function searchAll(query) {
    // Стартираме всички търсения паралелно
    const results = await Promise.all([
        searchOpenFoodFacts(query)
        // Тук просто добавяш: searchMyNewApi(query)
    ]);
    
    // Обединяваме и връщаме плосък списък
    return results.flat();
}

module.exports = { searchAll };

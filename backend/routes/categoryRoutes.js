const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');

const categoriesPath = path.join(__dirname, '..', 'config', 'categories.json');

// Get categories
router.get('/', authenticate, async (req, res) => {
  try {
    const data = await fs.readFile(categoriesPath, 'utf8');
    const categories = JSON.parse(data);
    res.json(categories);
  } catch (error) {
    if (error.code === 'ENOENT') {
      // Return default categories if file doesn't exist
      const defaultCategories = {
        income: ['Paiement client', 'Avance', 'Acompte', 'Solde final', 'Autre'],
        expense: [
          'Matériaux',
          "Main d'œuvre",
          'Sous-traitance',
          'Location équipement',
          'Transport',
          'Fournitures',
          'Services',
          'Autre',
        ],
      };
      res.json(defaultCategories);
    } else {
      console.error('Erreur lecture catégories:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
});

// Update categories
router.put('/', authenticate, managerAuth, async (req, res) => {
  try {
    const { income, expense } = req.body;

    if (!Array.isArray(income) || !Array.isArray(expense)) {
      return res.status(400).json({ error: 'income et expense doivent être des tableaux' });
    }

    const categories = { income, expense };
    await fs.writeFile(categoriesPath, JSON.stringify(categories, null, 2));

    res.json({ message: 'Catégories mises à jour', categories });
  } catch (error) {
    console.error('Erreur mise à jour catégories:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;

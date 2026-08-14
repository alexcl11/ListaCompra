const fs = require('fs');
const https = require('https');

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch(e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

const allProductsMap = new Map(); // Use a map to avoid duplicates

function extractProducts(productsArray, categoryName) {
  productsArray.forEach(prod => {
    if (allProductsMap.has(prod.id)) return; // Prevent duplicates

    let tipoVenta = 'unidad';
    let precio = prod.price_instructions.unit_price;

    if (prod.price_instructions.size_format === 'kg' && prod.price_instructions.approx_size) {
      tipoVenta = 'peso';
      precio = prod.price_instructions.bulk_price; 
    }

    allProductsMap.set(prod.id, {
      mercadona_id: prod.id,
      nombre: prod.display_name.replace(/'/g, "''"),
      precio: parseFloat(precio || 0),
      imagen_url: prod.thumbnail,
      categoria: categoryName.replace(/'/g, "''"),
      tipo_venta: tipoVenta
    });
  });
}

// Función recursiva para explorar categorías
async function exploreCategory(categoryId, parentCategoryName) {
  try {
    await new Promise(r => setTimeout(r, 100)); // Rate limit
    const data = await fetchJson(`https://tienda.mercadona.es/api/categories/${categoryId}/`);
    
    // Si la categoría tiene productos directamente
    if (data.products && data.products.length > 0) {
      extractProducts(data.products, parentCategoryName);
    }
    
    // Si la categoría tiene subcategorías, explorarlas recursivamente
    if (data.categories && data.categories.length > 0) {
      for (const subCat of data.categories) {
        // En Mercadona a veces los productos vienen anidados dentro del array categories de la respuesta
        if (subCat.products && subCat.products.length > 0) {
            extractProducts(subCat.products, parentCategoryName);
        } else {
            await exploreCategory(subCat.id, parentCategoryName);
        }
      }
    }
  } catch (e) {
    console.error(`Error explorando categoría ${categoryId}:`, e.message);
  }
}

async function run() {
  console.log('Fetching Mercadona root index...');
  let rootData;
  try {
    rootData = await fetchJson('https://tienda.mercadona.es/api/categories/');
  } catch (e) {
    console.error('Error fetching root:', e);
    return;
  }

  // Exploramos TODOS los rootCategories
  for (let i = 0; i < rootData.results.length; i++) {
    const rootCat = rootData.results[i];
    console.log(`Processing root category: ${rootCat.name} (${i+1}/${rootData.results.length})`);
    
    if (rootCat.categories) {
      for (const subCat of rootCat.categories) {
         console.log(`  Exploring subcategory: ${subCat.name} (ID: ${subCat.id})`);
         await exploreCategory(subCat.id, rootCat.name);
      }
    }
  }

  const allProducts = Array.from(allProductsMap.values());
  console.log(`\nTotal products fetched: ${allProducts.length}`);

  // Generate SQL
  let sql = `-- SEED CON PRODUCTOS REALES DE MERCADONA\n\n`;
  sql += `TRUNCATE TABLE productos CASCADE;\n\n`; 
  
  const CHUNK_SIZE = 500;
  for (let i = 0; i < allProducts.length; i += CHUNK_SIZE) {
    const chunk = allProducts.slice(i, i + CHUNK_SIZE);
    sql += `INSERT INTO productos (nombre, precio, categoria, imagen_url, tipo_venta, mercadona_id) VALUES\n`;
    const values = chunk.map(p => 
      `('${p.nombre}', ${p.precio}, '${p.categoria}', '${p.imagen_url}', '${p.tipo_venta}', '${p.mercadona_id}')`
    );
    sql += values.join(',\n') + ';\n\n';
  }

  fs.writeFileSync('seed_mercadona_reales.sql', sql);
  console.log('Saved to seed_mercadona_reales.sql');
}

run();

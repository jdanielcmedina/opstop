import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'opstop',
  port: parseInt(process.env.DB_PORT) || 5432,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // Increased for remote connections
  // Additional options for remote connections
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

// Helper function to convert MySQL-style queries (? placeholders) to PostgreSQL ($1, $2, etc)
// Also handles arrays in IN clauses
function convertQuery(query, params) {
  if (!params || !Array.isArray(params) || !query.includes('?')) {
    return { query, params };
  }
  
  const flatParams = [];
  let paramIndex = 1;
  let paramIndexInParams = 0; // Track which parameter we're processing from the original params array
  
  // Replace ? placeholders, expanding arrays for IN clauses
  const convertedQuery = query.replace(/\?/g, (match, offset) => {
    // Check if this ? is part of an IN (?) clause - look back further
    const beforeMatch = query.substring(Math.max(0, offset - 20), offset);
    const isInClause = /\bIN\s*\(\s*$/.test(beforeMatch);
    
    const currentParam = params[paramIndexInParams];
    
    // If it's an array and we're in an IN clause, expand it
    if (isInClause && Array.isArray(currentParam) && currentParam.length > 0) {
      // Expand array into multiple placeholders
      const placeholders = currentParam.map(() => `$${paramIndex++}`).join(', ');
      flatParams.push(...currentParam);
      paramIndexInParams++; // Move to next parameter in original array
      return placeholders;
    } else if (Array.isArray(currentParam) && currentParam.length === 0) {
      // Empty array in IN clause - PostgreSQL doesn't support this well, use a condition that's always false
      flatParams.push(null);
      paramIndexInParams++; // Move to next parameter in original array
      return 'NULL';
    } else {
      // Regular placeholder
      flatParams.push(currentParam);
      paramIndexInParams++; // Move to next parameter in original array
      return `$${paramIndex++}`;
    }
  });
  
  return { query: convertedQuery, params: flatParams };
}

// Wrapper to make pool.query compatible with MySQL-style usage
const originalQuery = pool.query.bind(pool);

pool.query = async function(text, params = []) {
  // Convert MySQL-style query to PostgreSQL
  const { query: convertedQuery, params: convertedParams } = convertQuery(text, params);
  
  // Execute query
  const result = await originalQuery(convertedQuery, convertedParams);
  
  // Convert PostgreSQL result format to MySQL-like format [rows, metadata]
  // For INSERT queries, PostgreSQL returns the inserted row with id
  const metadata = {
    insertId: result.rows[0]?.id || null,
    affectedRows: result.rowCount || 0
  };
  
  return [result.rows, metadata];
};

export default pool;

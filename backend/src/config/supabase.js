'use strict';

/**
 * src/config/supabase.js
 * Klien @supabase/supabase-js khusus untuk Supabase Storage.
 *
 * Menggunakan service role key di sisi server (NFR-13: tidak pernah ke frontend).
 * Akses tabel basis data tetap melalui Sequelize (src/config/database.js).
 */

const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

const supabase = env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
          auth: {
              persistSession: false,
              autoRefreshToken: false,
          },
      })
    : null;

function getSupabaseClient() {
    if (!supabase) {
        throw new Error(
            'SUPABASE_URL dan SUPABASE_SERVICE_KEY harus diisi di backend/.env sebelum memakai Storage.'
        );
    }
    return supabase;
}

module.exports = supabase;
module.exports.getSupabaseClient = getSupabaseClient;

/* =========================================================
   AWADENO ERP 2027 - MAIN ENTRY POINT
   ========================================================= */

   'use strict';

   import { supabase } from './supabaseClient.js';
   import './app.js';
   
   window.supabase = supabase;
   
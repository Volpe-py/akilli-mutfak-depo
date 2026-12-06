/* ============================================================================
   TUBITAK 2209-A — Profesyonel Mutfak & Egitim Deposu (v1.1)
   Cok Katmanli Vektor SVG Gida Illustrasyonlari & Ince Cizgili UI Ikonlari
   Sifir Harici CDN, Sifir Unicode Emoji
   ============================================================================ */

(function (global) {
  "use strict";

  const FOOD_SVGS = {
    zeytin: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="52" rx="22" ry="5" fill="#E2E8F0"/>
        <!-- Zeytin yapraklari -->
        <path d="M31 24 C23 13 13 12 9 18 C14 23 22 26 31 24Z" fill="#4D7C0F"/>
        <path d="M12 18 L29 23" stroke="#A3E635" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M35 23 C43 12 52 12 56 17 C51 22 43 25 35 23Z" fill="#3F6212"/>
        <path d="M53 17 L37 22" stroke="#84CC16" stroke-width="1.2" stroke-linecap="round"/>
        <!-- Yesil zeytin -->
        <ellipse cx="42" cy="37" rx="11" ry="13.5" transform="rotate(18 42 37)" fill="#65A30D"/>
        <ellipse cx="42" cy="37" rx="9" ry="11.5" transform="rotate(18 42 37)" fill="#84CC16"/>
        <ellipse cx="38.5" cy="32" rx="2.6" ry="5.5" transform="rotate(18 38.5 32)" fill="#D9F99D" opacity="0.75"/>
        <circle cx="45" cy="46.5" r="2.6" fill="#DC2626"/>
        <!-- Siyah zeytin -->
        <ellipse cx="23" cy="38" rx="11.5" ry="14" transform="rotate(-16 23 38)" fill="#0F172A"/>
        <ellipse cx="22.5" cy="37.5" rx="9.5" ry="12" transform="rotate(-16 22.5 37.5)" fill="#1E293B"/>
        <ellipse cx="18.5" cy="32.5" rx="2.4" ry="5.5" transform="rotate(-16 18.5 32.5)" fill="#94A3B8" opacity="0.65"/>
        <circle cx="17.5" cy="29" r="1.2" fill="#FFFFFF" opacity="0.85"/>
        <!-- On kucuk siyah zeytin -->
        <ellipse cx="33" cy="46" rx="8.5" ry="7" fill="#0F172A"/>
        <ellipse cx="30" cy="43.5" rx="3" ry="1.5" transform="rotate(-12 30 43.5)" fill="#64748B" opacity="0.7"/>
      </svg>`,

    peynir: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="53" rx="23" ry="5" fill="#E2E8F0"/>
        <!-- Arka beyaz peynir blogu -->
        <path d="M10 25 L34 15 L52 22 L28 32 Z" fill="#FFFDF5"/>
        <path d="M10 25 L28 32 L28 49 L10 42 Z" fill="#F1F5F9"/>
        <path d="M28 32 L52 22 L52 39 L28 49 Z" fill="#E2E8F0"/>
        <circle cx="17" cy="35" r="2.2" fill="#CBD5E1"/>
        <circle cx="22" cy="41" r="1.6" fill="#CBD5E1"/>
        <!-- On ucgen kasar dilimi -->
        <path d="M24 34 L54 24 L56 36 L26 42 Z" fill="#FEF08A"/>
        <path d="M24 34 L56 36 L56 50 L24 49 Z" fill="#FACC15"/>
        <path d="M24 34 L26 42 L26 49 L24 49 Z" fill="#EAB308"/>
        <!-- Gozenekler ve isik yansimasi -->
        <circle cx="34" cy="43" r="3.4" fill="#CA8A04"/>
        <circle cx="34.5" cy="43.5" r="2.2" fill="#EAB308"/>
        <circle cx="46" cy="45" r="3.8" fill="#CA8A04"/>
        <circle cx="46.5" cy="45.5" r="2.5" fill="#EAB308"/>
        <circle cx="41" cy="39" r="2" fill="#CA8A04"/>
        <path d="M29 33 L49 27" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
      </svg>`,

    yumurta: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Viyol / sepet tabani -->
        <path d="M9 39 L55 39 L50 53 C49.4 54.8 47.8 56 46 56 L18 56 C16.2 56 14.6 54.8 14 53 Z" fill="#D6C7B2"/>
        <path d="M12 43 L52 43 L49 52 L15 52 Z" fill="#C4B199"/>
        <!-- Sol organik yumurta -->
        <path d="M23 14 C15.5 14 11 26 11 35 C11 42 16 46 23 46 C30 46 35 42 35 35 C35 26 30.5 14 23 14Z" fill="#E7C8A0"/>
        <path d="M23 15 C16.5 15 12.5 26 12.5 34.5 C12.5 40.5 16.5 44 22.5 44 C28 44 32 40.5 32 34.5 C32 26 28.5 15 23 15Z" fill="#F3D9B5"/>
        <ellipse cx="18.5" cy="26" rx="2.5" ry="6" transform="rotate(14 18.5 26)" fill="#FFFBEB" opacity="0.8"/>
        <!-- Sag organik yumurta -->
        <path d="M41 16 C33.5 16 29 27 29 36 C29 43 34 47 41 47 C48 47 53 43 53 36 C53 27 48.5 16 41 16Z" fill="#F5E6D3"/>
        <path d="M41 17 C35 17 31 27 31 35.5 C31 41.5 35 45 41 45 C46.5 45 50.5 41.5 50.5 35.5 C50.5 27 47 17 41 17Z" fill="#FFF7ED"/>
        <ellipse cx="37" cy="27.5" rx="2.4" ry="5.5" transform="rotate(12 37 27.5)" fill="#FFFFFF" opacity="0.9"/>
        <!-- Viyol on dudagi -->
        <path d="M9 39 C15 44 27 44 32 39 C37 44 49 44 55 39 L53 45 C48 48 37 48 32 44 C27 48 16 48 11 45 Z" fill="#BCA58A"/>
      </svg>`,

    bal: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="55" rx="18" ry="4" fill="#E2E8F0"/>
        <!-- Cam kavanoz -->
        <rect x="15" y="19" width="34" height="36" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5"/>
        <!-- Altin bal dolgusu -->
        <path d="M16.5 28 C23 25 41 25 47.5 28 L47.5 45 C47.5 50 43.5 53.5 38.5 53.5 L25.5 53.5 C20.5 53.5 16.5 50 16.5 45 Z" fill="#F59E0B"/>
        <path d="M16.5 28 C23 26 41 26 47.5 28 L47.5 33 C41 31 23 31 16.5 33 Z" fill="#FBBF24"/>
        <!-- Kavanoz etiketi -->
        <rect x="21" y="34" width="22" height="13" rx="3" fill="#FFFBEB" stroke="#D97706" stroke-width="1"/>
        <path d="M27 40.5 L30 37.5 L34 37.5 L37 40.5 L34 43.5 L30 43.5 Z" fill="#F59E0B" opacity="0.85"/>
        <!-- Kapak ve bez bag -->
        <rect x="19" y="11" width="26" height="8" rx="3.5" fill="#B45309"/>
        <rect x="21" y="12.5" width="12" height="2" rx="1" fill="#F59E0B" opacity="0.6"/>
        <rect x="17" y="18" width="30" height="3" rx="1.5" fill="#92400E"/>
        <!-- Cam parlamasi -->
        <path d="M20 25 L20 46" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
      </svg>`,

    tereyagi: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="49" rx="26" ry="7.5" fill="#CBD5E1"/>
        <ellipse cx="32" cy="47.5" rx="23" ry="5.5" fill="#FFFFFF"/>
        <!-- Ana tereyagi blogu -->
        <path d="M12 31 L36 22 L51 28 L27 37 Z" fill="#FEF9C3"/>
        <path d="M12 31 L27 37 L27 47 L12 41 Z" fill="#FDE047"/>
        <path d="M27 37 L51 28 L51 38 L27 47 Z" fill="#EAB308"/>
        <path d="M16 30 L35 23.5" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.8"/>
        <!-- Kesilmis on dilim -->
        <path d="M40 40 L52 35.5 L56 37.5 L44 42 Z" fill="#FEF9C3"/>
        <path d="M40 40 L44 42 L44 49 L40 47 Z" fill="#FDE047"/>
        <path d="M44 42 L56 37.5 L56 44.5 L44 49 Z" fill="#CA8A04"/>
      </svg>`,

    sarkuteri: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Tabak -->
        <ellipse cx="32" cy="47" rx="25" ry="9" fill="#E2E8F0"/>
        <ellipse cx="32" cy="45.5" rx="22" ry="7" fill="#FFFFFF"/>
        <!-- Arka dilim -->
        <ellipse cx="24" cy="34" rx="12" ry="11" fill="#991B1B"/>
        <ellipse cx="24" cy="34" rx="10" ry="9" fill="#B91C1C"/>
        <circle cx="21" cy="32" r="1.5" fill="#FEE2E2"/>
        <circle cx="27" cy="36" r="1.2" fill="#FEE2E2"/>
        <circle cx="23" cy="38" r="1" fill="#FECACA"/>
        <!-- Orta dilim -->
        <ellipse cx="35" cy="36" rx="12.5" ry="11.5" fill="#7F1D1D"/>
        <ellipse cx="35" cy="36" rx="10.5" ry="9.5" fill="#DC2626"/>
        <circle cx="32" cy="33" r="1.6" fill="#FFF1F2"/>
        <circle cx="38" cy="35" r="1.4" fill="#FEE2E2"/>
        <circle cx="35" cy="40" r="1.3" fill="#FFF1F2"/>
        <!-- On dilim -->
        <ellipse cx="43" cy="41" rx="11" ry="9.5" fill="#991B1B"/>
        <ellipse cx="43" cy="41" rx="9" ry="7.8" fill="#EF4444"/>
        <circle cx="40" cy="39" r="1.4" fill="#FFF1F2"/>
        <circle cx="46" cy="42" r="1.3" fill="#FEE2E2"/>
        <circle cx="42" cy="44" r="1" fill="#FFF1F2"/>
      </svg>`,

    ekmek: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="51" rx="24" ry="5" fill="#E2E8F0"/>
        <!-- Somun govdesi -->
        <path d="M9 40 C9 25 19 17 32 17 C45 17 55 25 55 40 C55 46 50 49 44 49 L20 49 C14 49 9 46 9 40Z" fill="#B45309"/>
        <path d="M11 39 C11 26 20 19 32 19 C44 19 53 26 53 39 C53 43.5 48 46 43 46 L21 46 C16 46 11 43.5 11 39Z" fill="#D97706"/>
        <path d="M15 33 C18 24 25 20.5 32 20.5 C39 20.5 46 24 49 33" fill="#F59E0B" opacity="0.55"/>
        <!-- Ekmek cizikleri -->
        <path d="M20 26 L26 35" stroke="#FEF3C7" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M29 23 L35 34" stroke="#FEF3C7" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M38 25 L44 35" stroke="#FEF3C7" stroke-width="2.4" stroke-linecap="round"/>
        <!-- Un serpmesi -->
        <circle cx="24" cy="24" r="1" fill="#FFFBEB" opacity="0.8"/>
        <circle cx="34" cy="22" r="1.1" fill="#FFFBEB" opacity="0.8"/>
        <circle cx="43" cy="27" r="1" fill="#FFFBEB" opacity="0.7"/>
      </svg>`,

    domates: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="53" rx="22" ry="4.5" fill="#E2E8F0"/>
        <!-- Butun domates -->
        <circle cx="24" cy="31" r="15" fill="#B91C1C"/>
        <circle cx="24" cy="30" r="13.5" fill="#DC2626"/>
        <ellipse cx="18.5" cy="24.5" rx="4.2" ry="2.4" transform="rotate(-28 18.5 24.5)" fill="#FCA5A5" opacity="0.65"/>
        <path d="M24 13 C23 17 18 17 15.5 19.5 C19 19.5 21.5 21 24 23 C26.5 21 29 19.5 32.5 19.5 C30 17 25 17 24 13Z" fill="#15803D"/>
        <path d="M24 11 L24 16" stroke="#166534" stroke-width="2" stroke-linecap="round"/>
        <!-- Yarim kesit domates -->
        <circle cx="41" cy="40" r="14.5" fill="#991B1B"/>
        <circle cx="41" cy="40" r="12" fill="#FCA5A5"/>
        <circle cx="41" cy="40" r="10.2" fill="#EF4444"/>
        <!-- Cekirdek odaciklari -->
        <path d="M39 33 C35 34 33 37 34 40 C36 39 37.5 38.5 39 38.5 Z" fill="#B91C1C"/>
        <path d="M43 33 C47 34 49 37 48 40 C46 39 44.5 38.5 43 38.5 Z" fill="#B91C1C"/>
        <path d="M39 47 C35 46 33 43 34 41 C36 41.5 37.5 42 39 42 Z" fill="#B91C1C"/>
        <path d="M43 47 C47 46 49 43 48 41 C46 41.5 44.5 42 43 42 Z" fill="#B91C1C"/>
        <circle cx="36" cy="36.5" r="1.1" fill="#FEF08A"/>
        <circle cx="46" cy="36.5" r="1.1" fill="#FEF08A"/>
        <circle cx="36.5" cy="43.5" r="1.1" fill="#FEF08A"/>
        <circle cx="45.5" cy="43.5" r="1.1" fill="#FEF08A"/>
      </svg>`,

    sogan: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="54" rx="22" ry="4" fill="#E2E8F0"/>
        <!-- Filiz -->
        <path d="M23 10 C21 14 21 17 23 19 C25 17 26 13 27 9" stroke="#65A30D" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M25 11 C27 14 28 17 26 19" stroke="#84CC16" stroke-width="2" stroke-linecap="round"/>
        <!-- Butun sogan -->
        <path d="M24 18 C14 21 9 29 11 39 C13 47 20 51 26 51 C33 51 39 45 39 37 C39 27 33 21 24 18Z" fill="#B45309"/>
        <path d="M24 19 C15 22 11 29 13 38 C14.5 45 20 49 25.5 49 C31.5 49 36.5 44 36.5 36.5 C36.5 28 31.5 22 24 19Z" fill="#D97706"/>
        <path d="M23 20 C17 24 15 32 17 42" stroke="#92400E" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
        <path d="M26 20 C30 25 32 33 30 43" stroke="#FBBF24" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
        <!-- Kesit yarim sogan -->
        <path d="M43 27 C34 29 29 36 30 44 C31 51 37 55 44 55 C51 55 56 50 56 42 C56 34 51 29 43 27Z" fill="#B45309"/>
        <path d="M43 29.5 C36 31.5 32 37 33 43.5 C34 49 38.5 52.5 44 52.5 C49.5 52.5 53.5 48 53.5 42 C53.5 36 49 31.5 43 29.5Z" fill="#FFFBEB"/>
        <ellipse cx="43.2" cy="42" rx="7.6" ry="8.4" stroke="#FDE68A" stroke-width="1.8"/>
        <ellipse cx="43.2" cy="42.5" rx="4.2" ry="5" stroke="#F59E0B" stroke-width="1.5"/>
        <circle cx="43.2" cy="43" r="1.4" fill="#FDE68A"/>
      </svg>`,

    yogurt: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="21" ry="4" fill="#E2E8F0"/>
        <!-- Arka sut sisesi -->
        <rect x="39" y="13" width="10" height="4" rx="1.5" fill="#2563EB"/>
        <path d="M40 17 L48 17 L52 26 L52 52 C52 53.5 50.8 54.5 49.3 54.5 L38.7 54.5 C37.2 54.5 36 53.5 36 52 L36 26 Z" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.4"/>
        <rect x="37" y="34" width="14" height="10" fill="#DBEAFE"/>
        <!-- On yogurt kovasi -->
        <path d="M10 24 L42 24 L38.5 52.5 C38.2 54.5 36.5 56 34.5 56 L17.5 56 C15.5 56 13.8 54.5 13.5 52.5 Z" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
        <path d="M11.3 33 L40.7 33 L39 47 L13 47 Z" fill="#2563EB"/>
        <ellipse cx="26" cy="40" rx="8" ry="4.8" fill="#FFFFFF"/>
        <path d="M21.5 40.5 C23.5 38 28.5 38 30.5 40.5 C28.5 42.5 23.5 42.5 21.5 40.5Z" fill="#DBEAFE"/>
        <!-- Kapak ve krema -->
        <ellipse cx="26" cy="23.5" rx="17.5" ry="5" fill="#1D4ED8"/>
        <ellipse cx="26" cy="23" rx="15" ry="3.8" fill="#FFFFFF"/>
        <path d="M19 22.5 C22 19 30 18.5 33 22 C30 24 22 24 19 22.5Z" fill="#F1F5F9"/>
      </svg>`,

    et: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="7" y="20" width="50" height="33" rx="9" fill="#CBD5E1"/>
        <rect x="10" y="23" width="44" height="27" rx="6.5" fill="#F8FAFC"/>
        <!-- Mermerimsi dokulu et kupleri -->
        <rect x="13" y="25" width="12.5" height="10.5" rx="3" fill="#991B1B"/>
        <rect x="14" y="25.5" width="10.5" height="8" rx="2.5" fill="#B91C1C"/>
        <path d="M15.5 29 C18 27.5 20.5 31 23.5 28" stroke="#FEE2E2" stroke-width="1.3" stroke-linecap="round"/>

        <rect x="26.5" y="24.5" width="13" height="11" rx="3" fill="#B91C1C"/>
        <rect x="27.5" y="25" width="11" height="8.5" rx="2.5" fill="#DC2626"/>
        <path d="M29 29 C32 27 35 31.5 37.5 28.5" stroke="#FFF1F2" stroke-width="1.3" stroke-linecap="round"/>

        <rect x="40.5" y="26" width="10.5" height="9.5" rx="2.8" fill="#7F1D1D"/>
        <path d="M42.5 30 L49 28.5" stroke="#FECACA" stroke-width="1.2" stroke-linecap="round"/>

        <rect x="15" y="36.5" width="13" height="10.5" rx="3" fill="#B91C1C"/>
        <rect x="16" y="37" width="11" height="8.2" rx="2.5" fill="#DC2626"/>
        <path d="M18 40.5 C20.5 38.5 23.5 42.5 26 40" stroke="#FEE2E2" stroke-width="1.3" stroke-linecap="round"/>

        <rect x="29.5" y="36" width="12" height="11" rx="3" fill="#991B1B"/>
        <path d="M31.5 40 C34.5 42 37 38 39.5 41" stroke="#FECACA" stroke-width="1.3" stroke-linecap="round"/>

        <rect x="42.5" y="36.5" width="9" height="9.5" rx="2.6" fill="#DC2626"/>
        <path d="M44 40.5 L49.5 39" stroke="#FFF1F2" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M14 22 L50 22" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>
      </svg>`,

    sebze: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="54" rx="22" ry="4" fill="#E2E8F0"/>
        <!-- Yesil kabak govdesi -->
        <path d="M13 46 C10 42 15 31 24 22 C33 13 42 10 47 14 C51 18 48 28 39 37 C30 46 18 50 13 46Z" fill="#3F6212"/>
        <path d="M15 44 C13 40.5 17 31 25 23 C33 15 41 12.5 45 16 C48.5 19.5 46 28 38 36 C30 44 19 47.5 15 44Z" fill="#4D7C0F"/>
        <path d="M19 42 C24 36 34 26 42 18" stroke="#A3E635" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
        <path d="M46 14 L51 9" stroke="#365314" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Taze yaprak detayi -->
        <path d="M17 24 C12 20 12 14 18 13 C22 15 22 21 17 24Z" fill="#16A34A"/>
        <!-- Kesit kabak dilimi -->
        <circle cx="44" cy="44" r="10.5" fill="#4D7C0F"/>
        <circle cx="44" cy="44" r="8.5" fill="#ECFCCB"/>
        <ellipse cx="44" cy="44" rx="4.5" ry="3.4" fill="#D9F99D"/>
        <circle cx="42" cy="43" r="0.9" fill="#65A30D"/>
        <circle cx="46" cy="43" r="0.9" fill="#65A30D"/>
        <circle cx="44" cy="46" r="0.9" fill="#65A30D"/>
      </svg>`,

    baharat: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#E2E8F0"/>
        <!-- Cam kavanoz -->
        <rect x="17" y="20" width="30" height="35" rx="7.5" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1.5"/>
        <rect x="19" y="22" width="26" height="31" rx="6" fill="#F8FAFC"/>
        <!-- Tanecikli baharat dolgusu -->
        <path d="M19 32 C25 29.5 39 29.5 45 32 L45 48 C45 50.8 42.8 53 40 53 L24 53 C21.2 53 19 50.8 19 48 Z" fill="#92400E"/>
        <path d="M19 32 C25 30 39 30 45 32 L45 36.5 C39 34.5 25 34.5 19 36.5 Z" fill="#D97706"/>
        <circle cx="25" cy="41" r="1.2" fill="#78350F"/>
        <circle cx="33" cy="45" r="1.3" fill="#F59E0B" opacity="0.75"/>
        <circle cx="39" cy="40" r="1.2" fill="#78350F"/>
        <circle cx="28" cy="48" r="1.1" fill="#FBBF24" opacity="0.7"/>
        <circle cx="36" cy="49" r="1.1" fill="#451A03"/>
        <!-- Mantar kapak -->
        <rect x="21" y="15.5" width="22" height="4.5" rx="1.5" fill="#CBD5E1"/>
        <path d="M21 10 C21 9 22 8.5 23 8.5 L41 8.5 C42 8.5 43 9 43 10 L44 16 L20 16 Z" fill="#B45309"/>
        <circle cx="27" cy="12" r="0.8" fill="#78350F"/>
        <circle cx="35" cy="13" r="0.8" fill="#78350F"/>
        <path d="M22.5 25 L22.5 47" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
      </svg>`,

    yag: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="15" ry="3.5" fill="#E2E8F0"/>
        <!-- Sise boynu ve kapak -->
        <rect x="28" y="7" width="8" height="5" rx="1.5" fill="#1B4332"/>
        <path d="M29 12 L35 12 L36 22 C41 24 44 28.5 44 34 L44 50 C44 52.8 41.8 55 39 55 L25 55 C22.2 55 20 52.8 20 50 L20 34 C20 28.5 23 24 28 22 Z" fill="#FEF9C3" stroke="#CA8A04" stroke-width="1.5"/>
        <!-- Altin sarisi yag -->
        <path d="M21.5 32 C26 30 38 30 42.5 32 L42.5 49.5 C42.5 51.8 40.8 53.5 38.5 53.5 L25.5 53.5 C23.2 53.5 21.5 51.8 21.5 49.5 Z" fill="#EAB308"/>
        <path d="M21.5 32 C26 30.5 38 30.5 42.5 32 L42.5 36 C38 34.5 26 34.5 21.5 36 Z" fill="#FACC15"/>
        <!-- Zeytin dalı etiketi -->
        <rect x="24" y="38" width="16" height="10" rx="2.5" fill="#FFFBEB"/>
        <path d="M28 43 C30 40 34 40 36 43 C34 45 30 45 28 43Z" fill="#4D7C0F"/>
        <!-- Cam yansimasi -->
        <path d="M24 28 L24 48" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      </svg>`,

    bakliyat: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="55" rx="20" ry="4" fill="#E2E8F0"/>
        <!-- Kese / kavanoz govdesi -->
        <path d="M22 14 L42 14 L39 20 L48 31 C50 35 50 47 45 52 C42 54.5 37 55 32 55 C27 55 22 54.5 19 52 C14 47 14 35 16 31 L25 20 Z" fill="#E6D5B8" stroke="#B49A74" stroke-width="1.5"/>
        <!-- Bag ipi -->
        <rect x="23" y="19" width="18" height="3.2" rx="1.6" fill="#92400E"/>
        <!-- Acik pencere ve tanecikler -->
        <ellipse cx="32" cy="39" rx="12" ry="10" fill="#FFFBEB" stroke="#C4AD8A" stroke-width="1.2"/>
        <ellipse cx="27" cy="36" rx="2.3" ry="1.6" transform="rotate(-20 27 36)" fill="#D97706"/>
        <ellipse cx="33" cy="35" rx="2.3" ry="1.6" transform="rotate(15 33 35)" fill="#B45309"/>
        <ellipse cx="38" cy="38" rx="2.3" ry="1.6" transform="rotate(-10 38 38)" fill="#F59E0B"/>
        <ellipse cx="29" cy="41" rx="2.3" ry="1.6" transform="rotate(25 29 41)" fill="#92400E"/>
        <ellipse cx="35" cy="43" rx="2.3" ry="1.6" transform="rotate(-25 35 43)" fill="#D97706"/>
        <ellipse cx="25" cy="42" rx="2" ry="1.4" fill="#F59E0B"/>
      </svg>`,

    varsayilan: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="54" rx="20" ry="4" fill="#E2E8F0"/>
        <path d="M12 24 L32 14 L52 24 L32 34 Z" fill="#D8F3DC"/>
        <path d="M12 24 L32 34 L32 53 L12 43 Z" fill="#95D5B2"/>
        <path d="M32 34 L52 24 L52 43 L32 53 Z" fill="#52B788"/>
        <path d="M32 27 C27 24 27 19 32 17 C37 19 37 24 32 27Z" fill="#1B4332"/>
        <path d="M32 27 L32 19" stroke="#D8F3DC" stroke-width="1.2" stroke-linecap="round"/>
      </svg>`
  };

  function normalizeFoodKey(text) {
    return String(text || "")
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .trim();
  }

  function getFoodSvg(urunAdi) {
    const q = normalizeFoodKey(urunAdi);

    // 1. Sivi yag / zeytinyagi (zeytinden once kontrol et ki zeytinyagi yag sisesi alsin)
    if (/zeytinyag|sivi yag|aycicek yag|misir yag|kanola/.test(q)) return FOOD_SVGS.yag;
    // 2. Zeytin
    if (/zeytin/.test(q)) return FOOD_SVGS.zeytin;
    // 3. Peynir
    if (/peynir|kasar|lor|labne|cokelek|tulum|mozzarella|parmesan|cheddar/.test(q)) return FOOD_SVGS.peynir;
    // 4. Yumurta
    if (/yumurta/.test(q)) return FOOD_SVGS.yumurta;
    // 5. Bal / Recel / Tahin / Pekmez / Kaymak
    if (/bal\b|bal$|recel|pekmez|tahin|kaymak|marmelat|findik ezme/.test(q)) return FOOD_SVGS.bal;
    // 6. Tereyagi / Margarin
    if (/tereyag|margarin/.test(q)) return FOOD_SVGS.tereyagi;
    // 7. Sarkuteri
    if (/sucuk|pastirma|salam|sosis|jambon|kavurma/.test(q)) return FOOD_SVGS.sarkuteri;
    // 8. Ekmek & Unlu Mamuller
    if (/ekmek|un\b|yufka|galeta|simit|pide|lavas|bazlama/.test(q)) return FOOD_SVGS.ekmek;
    // 9. Domates & Salca
    if (/domates|salca|cherry|ceri/.test(q)) return FOOD_SVGS.domates;
    // 10. Kuru Sogan & Sarimsak
    if (/sogan|sarimsak|arpacik|pirasa/.test(q)) return FOOD_SVGS.sogan;
    // 11. Yogurt & Sut
    if (/yogurt|sut|ayran|krema|kefir/.test(q)) return FOOD_SVGS.yogurt;
    // 12. Kirmizi Et & Tavuk
    if (/kusbasi|kuzu|dana|kiyma|tavuk|bonfile|antrikot|biftek|hindi|balik|somon|\bet\b/.test(q)) return FOOD_SVGS.et;
    // 13. Sebzeler
    if (/kabak|patlican|biber|patates|havuc|salatalik|maydanoz|ispanak|brokoli|marul|roka|dereotu|mantar|sebze/.test(q)) return FOOD_SVGS.sebze;
    // 14. Baharat Kavanozu
    if (/kimyon|karabiber|pul biber|kekik|nane|tuz|baharat|sumak|zerdecal|tarcin|kori|isot|biberiye/.test(q)) return FOOD_SVGS.baharat;
    // 15. Bakliyat & Tahil
    if (/pirinc|bulgur|mercimek|nohut|fasulye|makarna|sehriye|kuskus|yulaf|bakliyat/.test(q)) return FOOD_SVGS.bakliyat;

    return FOOD_SVGS.varsayilan;
  }

  // Ince cizgili gomulu UI SVG ikonlari (Sifir Emoji)
  const UI_ICONS = {
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>`,
    sync: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`,
    chefHat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><line x1="6" y1="17" x2="18" y2="17"/></svg>`,
    studentCap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
    stamp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20h14"/><path d="M17 16H7a2 2 0 0 1-2-2v-1a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v1a2 2 0 0 1-2 2Z"/><path d="M10 10V6a2 2 0 1 1 4 0v4"/></svg>`,
    checkAll: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    barcode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 7v10"/><path d="M12 7v10"/><path d="M16 7v10"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    bulb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>`,
    thermometer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>`,
    droplet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    tursuJar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="3" rx="1"/><path d="M6 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V9Z"/><path d="M10 12c0 2 1 3.5 2 4.5 1-1 2-2.5 2-4.5"/><circle cx="10.5" cy="11" r="0.6" fill="currentColor"/><circle cx="13.5" cy="11" r="0.6" fill="currentColor"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    packagePlus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16h6"/><path d="M19 13v6"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>`,
    shieldCheck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`
  };

  global.FoodIcons = {
    FOOD_SVGS,
    UI_ICONS,
    getFoodSvg,
    normalizeFoodKey
  };
  global.getFoodSvg = getFoodSvg;
})(window);

-- Правило «Длинное тире не писать» (CLAUDE.md основного репозитория): заменяем U+2014 на дефис
-- в текстах, которые уже лежат в базе (демо-наполнение и настройки сайта). Символ задан кодом chr(8212).
CREATE OR REPLACE FUNCTION pg_temp.no_em_dash(t text) RETURNS text AS $$
  SELECT replace(replace(t, ' ' || chr(8212) || ' ', ' - '), chr(8212), '-')
$$ LANGUAGE sql IMMUTABLE;
--> statement-breakpoint
UPDATE "properties" SET
  "title" = pg_temp.no_em_dash("title"::text)::jsonb,
  "summary" = pg_temp.no_em_dash("summary"::text)::jsonb,
  "description" = pg_temp.no_em_dash("description"::text)::jsonb,
  "address" = pg_temp.no_em_dash("address"::text)::jsonb,
  "extra_specs" = pg_temp.no_em_dash("extra_specs"::text)::jsonb,
  "seo_title" = pg_temp.no_em_dash("seo_title"::text)::jsonb,
  "seo_description" = pg_temp.no_em_dash("seo_description"::text)::jsonb;
--> statement-breakpoint
UPDATE "property_types" SET
  "name" = pg_temp.no_em_dash("name"::text)::jsonb,
  "plural" = pg_temp.no_em_dash("plural"::text)::jsonb,
  "spec_template" = pg_temp.no_em_dash("spec_template"::text)::jsonb;
--> statement-breakpoint
UPDATE "districts" SET "city" = pg_temp.no_em_dash("city"::text)::jsonb, "name" = pg_temp.no_em_dash("name"::text)::jsonb;
--> statement-breakpoint
UPDATE "amenities" SET "name" = pg_temp.no_em_dash("name"::text)::jsonb;
--> statement-breakpoint
UPDATE "settings" SET "value" = pg_temp.no_em_dash("value"::text)::jsonb;

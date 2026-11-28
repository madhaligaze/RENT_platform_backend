-- Первый экран без слогана: заголовок называет, что сдаётся («Офисы, склады и торговые помещения в Алматы»),
-- подзаголовок больше не повторяет его. Заменяем ровно прежние демо-фразы; текст, который владелец уже
-- переписал в личном кабинете, замена не найдёт и не тронет. Перенос строки в JSON хранится как \n.
CREATE OR REPLACE FUNCTION pg_temp.hero_fix(t text) RETURNS text AS $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT v.a, v.b FROM (VALUES
      ('"Пространство\nдля вашего\nбизнеса"', '"Офисы, склады и торговые помещения в Алматы"'),
      ('"Бизнесіңізге\nарналған\nкеңістік"', '"Алматыдағы кеңселер, қоймалар және сауда үй-жайлары"'),
      ('"Space\nfor your\nbusiness"', '"Offices, warehouses and retail space in Almaty"'),
      ('"Офисы, склады и торговые помещения в Алматы. Актуальная доступность, честные цены, показ в день обращения."',
       '"Цены без комиссии, статус обновляется в тот же час, когда помещение занимают. Показываем объект в день обращения."'),
      ('"Алматыдағы кеңселер, қоймалар және сауда үй-жайлары. Нақты бос орындар, ашық бағалар, өтініш күні көрсетеміз."',
       '"Бағалар комиссиясыз, үй-жай жалға берілген сағатта мәртебесі жаңарады. Нысанды өтініш күні көрсетеміз."'),
      ('"Offices, warehouses and retail space in Almaty. Live availability, transparent pricing, viewings the same day."',
       '"No commission. Availability updates within the hour a space is taken. Viewings the same day."')
    ) AS v(a, b)
  LOOP
    t := replace(t, r.a, r.b);
  END LOOP;
  RETURN t;
END
$$ LANGUAGE plpgsql;
--> statement-breakpoint
UPDATE "settings" SET "value" = pg_temp.hero_fix("value"::text)::jsonb WHERE "key" = 'site';

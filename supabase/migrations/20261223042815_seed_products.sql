-- The four launch products. Safe to run again: existing products are left alone.
insert into public.products
  (slug, name, category, short_description, description, unit, highlights, image_url, price_inr, stock, low_stock_threshold, sort_order)
values
  ('ceremonial-matcha-powder', 'Ceremonial Matcha Powder', 'powder',
   'Stone-fine green tea powder for whisking with nothing but hot water.',
   'This is the matcha to drink straight. Whisk one level scoop into hot (not boiling) water and you get a bright green bowl with a soft foam, a gentle sweetness and a savoury finish. The tin makes about 15 bowls at 2 g each.',
   '30 g tin',
   array['About 15 bowls per tin', 'Best whisked at 75–80°C', 'Store sealed, cool and away from light'],
   '/images/ceremonial.webp', 799, 40, 8, 10),
  ('strawberry-matcha-latte', 'Strawberry Matcha Latte', 'latte',
   'Crushed strawberry, cold milk and a slow pour of matcha.',
   'Three layers in one glass: crushed strawberry at the bottom, cold milk through the middle and freshly whisked matcha on top. Stir it for something pink-green and creamy, or drink it in layers.',
   'Single serve, iced',
   array['Served cold', 'Contains dairy', 'Best enjoyed the same day'],
   '/images/strawberry.webp', 249, 25, 5, 20),
  ('vanilla-matcha-latte', 'Vanilla Matcha Latte', 'latte',
   'Whisked matcha over cold milk, rounded out with vanilla.',
   'The easiest way into matcha. Vanilla softens the grassy edge of the tea while the milk keeps it creamy, so the flavour stays green without turning bitter.',
   'Single serve, iced',
   array['Served cold', 'Contains dairy', 'Best enjoyed the same day'],
   '/images/vanilla.webp', 229, 25, 5, 30),
  ('matcha-starter-kit', 'Matcha Starter Kit', 'kit',
   'Bowl, bamboo whisk, scoop and a tin of ceremonial matcha.',
   'Everything for your first bowl in one box: a stoneware bowl, a bamboo whisk (chasen), a bamboo scoop (chashaku) and a tin of our ceremonial matcha. Follow the four steps on our home page and you will be whisking in a couple of minutes.',
   '4-piece set',
   array['Stoneware bowl and bamboo whisk', 'Bamboo scoop', 'Ceremonial matcha tin included'],
   '/images/kit.webp', 1499, 12, 3, 40)
on conflict (slug) do nothing;

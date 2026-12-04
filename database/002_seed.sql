-- Los 3 objetos de la demo. Marca, modelo, manuales e historial se completan con datos reales.
insert into objects (codigo, nombre) values
  ('computador', 'Computador'),
  ('impresora',  'Impresora'),
  ('bicicleta',  'Bicicleta')
on conflict (codigo) do nothing;

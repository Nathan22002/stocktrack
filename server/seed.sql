-- Fictional sample data
INSERT INTO products (sku, name, category, quantity, reorder_level, unit_price) VALUES
 ('GRN-001','Rice 5kg','Groceries',42,10,8500),
 ('GRN-002','Vegetable Oil 1L','Groceries',6,12,2400),
 ('BEV-001','Bottled Water (pack)','Beverages',80,20,1800),
 ('BEV-002','Malt Drink (crate)','Beverages',4,8,7200),
 ('HSE-001','Laundry Detergent 1kg','Household',25,10,3100),
 ('HSE-002','Toilet Roll (12 pack)','Household',0,6,4200),
 ('STA-001','Exercise Books (dozen)','Stationery',33,10,3600);

INSERT INTO movements (product_id, change, note) VALUES
 (1, 20, 'Supplier delivery'), (2, -8, 'Sales'), (4, -10, 'Sales'),
 (6, -6, 'Sales'), (3, 40, 'Supplier delivery');

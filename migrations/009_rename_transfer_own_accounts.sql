-- Migration 009: Rename the default 'Transfer' category to 'Own Accounts'.
--
-- "Transfer" was ambiguous next to person-to-person sends (which are also
-- transfers colloquially); this category only holds moves between the user's
-- own accounts. The SMS route looks the category up by this exact name.

UPDATE categories SET name = 'Own Accounts' WHERE name = 'Transfer' AND is_default = true;

# MondoPlay 2.0 — isolated implementation

Not ready for production. Do not deactivate or uninstall existing plugins, set cutover flags, or deploy this branch over wp-content.

Implemented: new database schema; admin-only read-only discovery of candidate storage keys; server-side weighted spin engine; idempotency ledger and transactional locking. New game disabled until verified migration and legacy writers stopped. No default odds, fabricated customer balances or automatic bonus.

Rule assumptions for review: steal transfers at most the opposing team balance; attack subtracts from opposing team balance only; shield absorbs one attack/steal. Personal points are not deducted by opposing team actions. No financial rewards are issued by this engine yet.

Required before cutover:
- Obtain exact active source of Team & Streak 1.2.49, Boss Đại Chiến 0.9.9, Monshop 1.3.14. Trace all metadata, options, custom tables, hooks, scheduled jobs and checkout coupon integration. Inventory is a heuristic, not proof of completeness.
- Confirm backup/restore and prepare staging or equivalent private test environment. Migrate identity by WordPress user ID; preserve personal points, team membership and team totals, streak day/level/timestamp, spin balances, voucher ownership and redemption state, outstanding rewards, weekly period/rank history, and reward conditions. Preserve missing values, never silently replace with zero. Reconcile every customer and reward, aggregate totals, and boundary dates. Freeze old writers for final delta/cutover. Rollback must preserve transactions made after cutover.
- Build mobile-first new poster with Laiky and Mơ and separate AI-created game art/icons. Horizontal Quay/BXH/Kho quà/Voucher/Luật navigation. Wheel and poster visible together; no old design or reused demo. Animation driven by committed outcomes; no fake points.
- Add read endpoints, streak/check-in, reward budget and stock reservations, WooCommerce voucher and checkout integration, mission/weekly settlement, admin rules versioning and simulation, public reward lists with privacy-safe ranking names, shared views on storefront/Coming Soon/account and actual Seller Center integration.
- Test transaction retries, simultaneous spins, shield/steal, odds validation, migration, coupons and refunds, permissions, device and reduced-motion layouts. Do not open sales.
- Run isolated pure rules test: php mondoplay-v2/tests/round-test.php. Database and browser tests are separate.

No production credentials, customer values or secrets belong in this repository.

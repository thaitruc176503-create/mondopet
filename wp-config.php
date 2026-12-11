<?php
/**
 * The base configuration for WordPress
 *
 * The wp-config.php creation script uses this file during the
 * installation. You don't have to use the web site, you can
 * copy this file to "wp-config.php" and fill in the values.
 *
 * This file contains the following configurations:
 *
 * * MySQL settings
 * * Secret keys
 * * Database table prefix
 * * ABSPATH
 *
 * @link https://codex.wordpress.org/Editing_wp-config.php
 *
 * @package WordPress
 */

/**
 * Database connection information is automatically provided.
 * There is no need to set or change the following database configuration
 * values:
 *   DB_HOST
 *   DB_NAME
 *   DB_USER
 *   DB_PASSWORD
 *   DB_CHARSET
 *   DB_COLLATE
 */

/**
 * Authentication Unique Keys and Salts.
 *
 * Change these to different unique phrases!
 * You can generate these using the {@link https://api.wordpress.org/secret-key/1.1/salt/ WordPress.org secret-key service}
 * You can change these at any point in time to invalidate all existing cookies. This will force all users to have to log in again.
 *
 * @since 2.6.0
 */

define('AUTH_KEY',         'gl~f$)T#nu+QzJBOT=8QX1@8|<kU._[vKsK%w@e#,aRo<P>dbgL[Vt*xj?=^*K=r');
define('SECURE_AUTH_KEY',  'n#x)]<v@3kg5SVl12eR*k{$#d]0WYd7Vx>W)OIpa[0.PX{zM4wq(D2dF0{eCq@7W');
define('LOGGED_IN_KEY',    'bch)Erw}P@42}vl.SIp=ChN55zh^!qI$wG?i#-tRF$DEZe?jqHW!]z5EE<6mlB*D');
define('NONCE_KEY',        'Lc*5421%RL|XY*WuOu=)o.Vwr?;,ZLSwuwWMZ*t{vqC~=+!)Z)WrQf)VW(jhQETl');
define('AUTH_SALT',        'AS?b@Xqc.~-VspwKr7tg)o_,.aq3P+qi_r[wnC9LW[.Gvc9j-ADdP=;%gn+r5A9L');
define('SECURE_AUTH_SALT', '1w7^iXfnva80g@0>UijKb|%o%!3TSoRQ9VRuVFPeXAhp$4.}7Wl#m]F<5j%7lXEv');
define('LOGGED_IN_SALT',   '8i{?5$=UM5VzdiKxJ[7*}|%nuBu>bwa}*YLK:@g6iUwCv3PliGjQ2R,K[Bss18xR');
define('NONCE_SALT',       'jN?$B4oZ)5lA2t)3$|,<]o*.cwc,_VyZt<ioi0R6Sd{l~(^.K?X,mA*<6@7.kGI^');

/**
 * WordPress Database Table prefix.
 *
 * You can have multiple installations in one database if you give each
 * a unique prefix. Only numbers, letters, and underscores please!
 */
$table_prefix  = 'wp_';

/**
 * For developers: WordPress debugging mode.
 *
 * Change this to true to enable the display of notices during development.
 * It is strongly recommended that plugin and theme developers use WP_DEBUG
 * in their development environments.
 *
 * For information on other constants that can be used for debugging,
 * visit the Codex.
 *
 * @link https://codex.wordpress.org/Debugging_in_WordPress
 */
if ( ! defined( 'WP_DEBUG') ) {
	define('WP_DEBUG', false);
}

/* That's all, stop editing! Happy blogging. */

/** Absolute path to the WordPress directory. */
if ( !defined('ABSPATH') )
  define('ABSPATH', dirname(__FILE__) . '/');

/** Sets up WordPress vars and included files. */
require_once(ABSPATH . 'wp-settings.php');

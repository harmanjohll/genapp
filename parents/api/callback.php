<?php
/* Where Singpass sends the browser back. Register this address as the redirect URL. */
$_GET["r"] = "sp.cb";
require __DIR__ . "/index.php";

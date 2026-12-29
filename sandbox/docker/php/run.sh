#!/bin/sh
exec php -n \
  -d disable_functions=exec,passthru,shell_exec,system,popen,proc_open,curl_exec,curl_multi_exec \
  -d display_errors=1 \
  -d log_errors=0 \
  /src/main.php

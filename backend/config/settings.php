<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Approved website settings
    |--------------------------------------------------------------------------
    |
    | Only keys listed here may be managed through the settings API. The
    | "public" flag controls whether a stored value is exposed by the
    | public settings endpoint; internal keys must never be exposed there.
    |
    */

    'keys' => [
        'site_name' => ['group' => 'general', 'public' => true, 'type' => 'string', 'max' => 255],
        'site_tagline' => ['group' => 'general', 'public' => true, 'type' => 'string', 'max' => 255],
        'site_description' => ['group' => 'general', 'public' => true, 'type' => 'string', 'max' => 1000],
        'contact_email' => ['group' => 'contact', 'public' => true, 'type' => 'email', 'max' => 255],
        'contact_phone' => ['group' => 'contact', 'public' => true, 'type' => 'string', 'max' => 50],
        'footer_text' => ['group' => 'footer', 'public' => true, 'type' => 'string', 'max' => 1000],
        'inquiry_notification_email' => ['group' => 'internal', 'public' => false, 'type' => 'email', 'max' => 255],
    ],

];

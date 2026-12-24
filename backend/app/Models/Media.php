<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['uploaded_by', 'disk', 'path', 'original_name', 'mime_type', 'size', 'alt_text', 'width', 'height'])]
class Media extends Model
{
    protected $table = 'media';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
        ];
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function pages(): HasMany
    {
        return $this->hasMany(Page::class, 'featured_image_id');
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class, 'featured_image_id');
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class, 'featured_image_id');
    }
}

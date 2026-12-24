<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class AdminMediaResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $data = [
            'id' => $this->id,
            'url' => Storage::disk($this->disk)->url($this->path),
            'alt_text' => $this->alt_text,
            'mime_type' => $this->mime_type,
            'width' => $this->width,
            'height' => $this->height,
            'size' => $this->size,
            'original_name' => $this->original_name,
            'uploaded_by' => $this->uploaded_by,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];

        if (isset($this->pages_count) || isset($this->posts_count) || isset($this->services_count)) {
            $data['featured_counts'] = [
                'pages' => $this->pages_count ?? 0,
                'posts' => $this->posts_count ?? 0,
                'services' => $this->services_count ?? 0,
            ];
        }

        return $data;
    }
}

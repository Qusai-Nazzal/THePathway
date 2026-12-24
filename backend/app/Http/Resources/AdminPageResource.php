<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminPageResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'body' => $this->body,
            'featured_image_id' => $this->featured_image_id,
            'featured_image' => $this->whenLoaded('featuredImage', fn (): ?MediaResource => $this->featuredImage ? new MediaResource($this->featuredImage) : null),
            'created_by' => $this->created_by,
            'creator' => $this->whenLoaded('creator', fn (): ?UserResource => $this->creator ? new UserResource($this->creator) : null),
            'seo_title' => $this->seo_title,
            'seo_description' => $this->seo_description,
            'status' => $this->status,
            'published_at' => $this->published_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}

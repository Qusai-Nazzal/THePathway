<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminServiceResource extends JsonResource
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
            'seo_title' => $this->seo_title,
            'seo_description' => $this->seo_description,
            'is_visible' => $this->is_visible,
            'sort_order' => $this->sort_order,
            'categories' => $this->whenLoaded('categories', fn (): AnonymousResourceCollection => CategoryResource::collection($this->categories)),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}

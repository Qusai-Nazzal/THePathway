<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class PostResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'body' => $this->body,
            'seo_title' => $this->seo_title,
            'seo_description' => $this->seo_description,
            'published_at' => $this->published_at,
            'author' => $this->whenLoaded('author', fn (): ?AuthorResource => $this->author ? new AuthorResource($this->author) : null),
            'featured_image' => $this->whenLoaded('featuredImage', fn (): ?MediaResource => $this->featuredImage ? new MediaResource($this->featuredImage) : null),
            'categories' => $this->whenLoaded('categories', fn (): AnonymousResourceCollection => CategoryResource::collection($this->categories)),
        ];
    }
}

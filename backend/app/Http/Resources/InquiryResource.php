<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InquiryResource extends JsonResource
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
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'subject' => $this->subject,
            'message' => $this->message,
            'status' => $this->status,
            'admin_notes' => $this->admin_notes,
            'handled_by' => $this->handled_by,
            'handled_at' => $this->handled_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'handler' => $this->whenLoaded('handler', fn (): ?UserResource => $this->handler ? new UserResource($this->handler) : null),
        ];
    }
}
